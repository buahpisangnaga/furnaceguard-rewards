#![no_std]
//! FurnaceGuard Rewards — escrow micro-reward keselamatan shift di Stellar (Soroban).
//!
//! Alur: supervisor membuat tugas + mengunci reward XLM di kontrak ini,
//! pekerja menandai tugas selesai, supervisor memverifikasi, kontrak
//! melepas reward ke pekerja. Semua langkah tercatat on-chain.
//! Supervisor juga bisa membatalkan tugas yang masih terbuka (refund).

use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, symbol_short, token, Address, Env, String,
};

pub const STATUS_OPEN: u32 = 0;
pub const STATUS_COMPLETED: u32 = 1;
pub const STATUS_RELEASED: u32 = 2;
pub const STATUS_CANCELLED: u32 = 3;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    TaskNotFound = 1,
    InvalidStatus = 2,
    InvalidReward = 3,
    NotSupervisor = 4,
    NotWorker = 5,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Task {
    pub id: u64,
    pub supervisor: Address,
    pub worker: Address,
    pub title: String,
    /// Reward dalam satuan terkecil token (stroops untuk XLM: 1 XLM = 10_000_000).
    pub reward: i128,
    pub status: u32,
}

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Token,
    NextId,
    Task(u64),
}

#[contract]
pub struct FurnaceGuard;

#[contractimpl]
impl FurnaceGuard {
    /// `token` = alamat Stellar Asset Contract token reward
    /// (testnet XLM native SAC: CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC).
    pub fn __constructor(env: Env, token: Address) {
        env.storage().instance().set(&DataKey::Token, &token);
        env.storage().instance().set(&DataKey::NextId, &1u64);
    }

    /// Supervisor membuat tugas dan mengunci `reward` dari saldonya ke kontrak.
    pub fn create_task(
        env: Env,
        supervisor: Address,
        worker: Address,
        title: String,
        reward: i128,
    ) -> Result<u64, Error> {
        supervisor.require_auth();
        if reward <= 0 {
            return Err(Error::InvalidReward);
        }
        let token_id: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let client = token::Client::new(&env, &token_id);
        client.transfer(&supervisor, &env.current_contract_address(), &reward);

        let id: u64 = env.storage().instance().get(&DataKey::NextId).unwrap_or(1);
        let task = Task {
            id,
            supervisor: supervisor.clone(),
            worker: worker.clone(),
            title,
            reward,
            status: STATUS_OPEN,
        };
        env.storage().persistent().set(&DataKey::Task(id), &task);
        env.storage().instance().set(&DataKey::NextId, &(id + 1));
        env.events()
            .publish((symbol_short!("created"), id), (supervisor, worker, reward));
        Ok(id)
    }

    /// Pekerja menandai tugas selesai (menunggu verifikasi supervisor).
    pub fn complete_task(env: Env, worker: Address, id: u64) -> Result<(), Error> {
        worker.require_auth();
        let mut task = Self::load(&env, id)?;
        if task.worker != worker {
            return Err(Error::NotWorker);
        }
        if task.status != STATUS_OPEN {
            return Err(Error::InvalidStatus);
        }
        task.status = STATUS_COMPLETED;
        env.storage().persistent().set(&DataKey::Task(id), &task);
        env.events().publish((symbol_short!("done"), id), worker);
        Ok(())
    }

    /// Supervisor memverifikasi tugas selesai; kontrak melepas reward ke pekerja.
    pub fn verify_release(env: Env, supervisor: Address, id: u64) -> Result<(), Error> {
        supervisor.require_auth();
        let mut task = Self::load(&env, id)?;
        if task.supervisor != supervisor {
            return Err(Error::NotSupervisor);
        }
        if task.status != STATUS_COMPLETED {
            return Err(Error::InvalidStatus);
        }
        task.status = STATUS_RELEASED;
        env.storage().persistent().set(&DataKey::Task(id), &task);
        let token_id: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let client = token::Client::new(&env, &token_id);
        client.transfer(
            &env.current_contract_address(),
            &task.worker,
            &task.reward,
        );
        env.events()
            .publish((symbol_short!("released"), id), (task.worker, task.reward));
        Ok(())
    }

    /// Supervisor membatalkan tugas yang masih terbuka; reward kembali (refund).
    pub fn cancel_refund(env: Env, supervisor: Address, id: u64) -> Result<(), Error> {
        supervisor.require_auth();
        let mut task = Self::load(&env, id)?;
        if task.supervisor != supervisor {
            return Err(Error::NotSupervisor);
        }
        if task.status != STATUS_OPEN {
            return Err(Error::InvalidStatus);
        }
        task.status = STATUS_CANCELLED;
        env.storage().persistent().set(&DataKey::Task(id), &task);
        let token_id: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let client = token::Client::new(&env, &token_id);
        client.transfer(
            &env.current_contract_address(),
            &task.supervisor,
            &task.reward,
        );
        env.events()
            .publish((symbol_short!("refunded"), id), (task.supervisor, task.reward));
        Ok(())
    }

    pub fn get_task(env: Env, id: u64) -> Result<Task, Error> {
        Self::load(&env, id)
    }

    pub fn task_count(env: Env) -> u64 {
        let next: u64 = env.storage().instance().get(&DataKey::NextId).unwrap_or(1);
        next - 1
    }

    pub fn token(env: Env) -> Address {
        env.storage().instance().get(&DataKey::Token).unwrap()
    }

    fn load(env: &Env, id: u64) -> Result<Task, Error> {
        env.storage()
            .persistent()
            .get(&DataKey::Task(id))
            .ok_or(Error::TaskNotFound)
    }
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::{testutils::Address as _, token::StellarAssetClient, Env};

    #[test]
    fn full_flow_create_complete_release() {
        let env = Env::default();
        env.mock_all_auths();

        let supervisor = Address::generate(&env);
        let worker = Address::generate(&env);
        let token_admin = Address::generate(&env);
        let sac = env.register_stellar_asset_contract_v2(token_admin.clone());
        let token_id = sac.address();
        StellarAssetClient::new(&env, &token_id).mint(&supervisor, &1_000_000_000);

        let contract_id = env.register(FurnaceGuard, (token_id.clone(),));
        let client = FurnaceGuardClient::new(&env, &contract_id);
        let token_client = token::Client::new(&env, &token_id);

        let id = client.create_task(
            &supervisor,
            &worker,
            &String::from_str(&env, "Cek APAR tidak terhalang"),
            &50_000_000, // 5 XLM
        );
        assert_eq!(id, 1);
        assert_eq!(token_client.balance(&contract_id), 50_000_000);
        assert_eq!(client.get_task(&id).status, STATUS_OPEN);

        client.complete_task(&worker, &id);
        assert_eq!(client.get_task(&id).status, STATUS_COMPLETED);

        client.verify_release(&supervisor, &id);
        assert_eq!(client.get_task(&id).status, STATUS_RELEASED);
        assert_eq!(token_client.balance(&worker), 50_000_000);
        assert_eq!(token_client.balance(&contract_id), 0);
    }

    #[test]
    fn cancel_refunds_supervisor() {
        let env = Env::default();
        env.mock_all_auths();
        let supervisor = Address::generate(&env);
        let worker = Address::generate(&env);
        let token_admin = Address::generate(&env);
        let sac = env.register_stellar_asset_contract_v2(token_admin.clone());
        let token_id = sac.address();
        StellarAssetClient::new(&env, &token_id).mint(&supervisor, &100_000_000);

        let contract_id = env.register(FurnaceGuard, (token_id.clone(),));
        let client = FurnaceGuardClient::new(&env, &contract_id);
        let token_client = token::Client::new(&env, &token_id);

        let id = client.create_task(
            &supervisor,
            &worker,
            &String::from_str(&env, "Platform bersih"),
            &80_000_000,
        );
        client.cancel_refund(&supervisor, &id);
        assert_eq!(client.get_task(&id).status, STATUS_CANCELLED);
        assert_eq!(token_client.balance(&supervisor), 100_000_000);
    }
}
