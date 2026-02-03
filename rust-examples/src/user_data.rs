//! # User Data Storage Pattern
//! 
//! This example demonstrates storing per-user data using PDAs.
//! Each user gets their own data account derived from their pubkey.

use solana_program::{
    account_info::AccountInfo,
    entrypoint::ProgramResult,
    msg,
    program_error::ProgramError,
    pubkey::Pubkey,
};

/// User data account structure
#[derive(Debug, Clone)]
pub struct UserData {
    /// The user's pubkey
    pub user: Pubkey,
    /// User's nickname
    pub nickname: String,
    /// User's score/reputation
    pub score: u64,
    /// Creation timestamp
    pub created_at: i64,
    /// Bump seed for PDA verification
    pub bump: u8,
}

impl UserData {
    pub const SEED_PREFIX: &'static [u8] = b"user_data";
}

/// Derives the user data PDA for a specific user
/// 
/// Seeds: ["user_data", user_pubkey]
pub fn derive_user_data_pda(user: &Pubkey, program_id: &Pubkey) -> (Pubkey, u8) {
    let seeds = &[UserData::SEED_PREFIX, user.as_ref()];
    Pubkey::find_program_address(seeds, program_id)
}

/// Validates a user data account
pub fn validate_user_data_account(
    account: &AccountInfo,
    expected_user: &Pubkey,
    program_id: &Pubkey,
) -> ProgramResult {
    let (expected_pda, _) = derive_user_data_pda(expected_user, program_id);
    
    if account.key != &expected_pda {
        msg!(
            "Invalid user data account. Expected: {}, Got: {}",
            expected_pda,
            account.key
        );
        return Err(ProgramError::InvalidSeeds);
    }
    
    if account.owner != program_id {
        return Err(ProgramError::IncorrectProgramId);
    }
    
    Ok(())
}

/// Example: Create or update user profile
pub fn create_or_update_user(
    program_id: &Pubkey,
    user_data_account: &AccountInfo,
    user_signer: &AccountInfo,
    nickname: &str,
) -> ProgramResult {
    // Validate that the PDA was derived from the signing user
    validate_user_data_account(user_data_account, user_signer.key, program_id)?;
    
    let (pda, bump) = derive_user_data_pda(user_signer.key, program_id);
    
    msg!("Creating user data for: {}", user_signer.key);
    msg!("PDA: {}", pda);
    msg!("Nickname: {}", nickname);
    
    let user_data = UserData {
        user: *user_signer.key,
        nickname: nickname.to_string(),
        score: 0,
        created_at: 0, // Would use Clock::get()?.unix_timestamp
        bump,
    };
    
    // Serialize and store...
    
    Ok(())
}

/// Example: Increment user score (permissionless - anyone can call)
pub fn increment_score(
    program_id: &Pubkey,
    user_data_account: &AccountInfo,
    target_user: &Pubkey,
) -> ProgramResult {
    // Anyone can call this, but we verify it's the correct user's PDA
    validate_user_data_account(user_data_account, target_user, program_id)?;
    
    msg!("Incrementing score for user: {}", target_user);
    
    // Deserialize, increment score, serialize...
    
    Ok(())
}

/// Example: Finding all user PDAs (for indexing/off-chain)
/// 
/// Note: In practice, you'd use an indexer or the getProgramAccounts RPC call
pub fn find_all_user_pdas(program_id: &Pubkey) -> Vec<Pubkey> {
    // This is a conceptual example
    // In production, use:
    // - getProgramAccounts with memcmp filter on first byte
    // - A dedicated indexer (Helius, QuickNode, etc.)
    
    vec![]
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[test]
    fn test_user_data_derivation() {
        let program_id = Pubkey::new_unique();
        let user = Pubkey::new_unique();
        
        let (pda1, bump1) = derive_user_data_pda(&user, &program_id);
        let (pda2, bump2) = derive_user_data_pda(&user, &program_id);
        
        assert_eq!(pda1, pda2);
        assert_eq!(bump1, bump2);
        assert!(!pda1.is_on_curve());
    }
    
    #[test]
    fn test_different_users_different_pdas() {
        let program_id = Pubkey::new_unique();
        let user1 = Pubkey::new_unique();
        let user2 = Pubkey::new_unique();
        
        let (pda1, _) = derive_user_data_pda(&user1, &program_id);
        let (pda2, _) = derive_user_data_pda(&user2, &program_id);
        
        assert_ne!(pda1, pda2);
    }
}
