//! # PDA Examples
//! 
//! This module demonstrates various Program Derived Address (PDA) patterns
//! and best practices for Solana programs.

pub mod associated_token;
pub mod escrow;
pub mod program_config;
pub mod user_data;

use solana_program::{
    account_info::AccountInfo,
    entrypoint,
    entrypoint::ProgramResult,
    msg,
    program_error::ProgramError,
    pubkey::Pubkey,
};

/// Program entrypoint
entrypoint!(process_instruction);

fn process_instruction(
    program_id: &Pubkey,
    accounts: &[AccountInfo],
    instruction_data: &[u8],
) -> ProgramResult {
    msg!("PDA Examples Program Entrypoint");
    
    // Instruction 0: Basic PDA derivation
    // Instruction 1: User data account
    // Instruction 2: Program config
    
    match instruction_data.first() {
        Some(0) => process_basic_pda(program_id, accounts),
        Some(1) => process_user_data(program_id, accounts),
        Some(2) => process_program_config(program_id, accounts),
        _ => Err(ProgramError::InvalidInstructionData),
    }
}

/// Demonstrates basic PDA derivation with canonical bump
fn process_basic_pda(program_id: &Pubkey, accounts: &[AccountInfo]) -> ProgramResult {
    msg!("=== Basic PDA Derivation Example ===");
    
    if accounts.is_empty() {
        return Err(ProgramError::NotEnoughAccountKeys);
    }
    
    let user_account = &accounts[0];
    
    // Derive PDA using a string seed + user pubkey
    let seeds = &[b"user_data", user_account.key.as_ref()];
    let (pda, bump) = Pubkey::find_program_address(seeds, program_id);
    
    msg!("User Key: {}", user_account.key);
    msg!("Derived PDA: {}", pda);
    msg!("Canonical Bump: {}", bump);
    
    // Demonstrate that create_program_address with the correct bump works
    let verify_seeds = &[b"user_data", user_account.key.as_ref(), &[bump]];
    let verified_pda = Pubkey::create_program_address(verify_seeds, program_id)
        .map_err(|_| ProgramError::InvalidSeeds)?;
    
    msg!("Verified PDA: {}", verified_pda);
    assert_eq!(pda, verified_pda);
    
    // Show that wrong bump fails
    if bump > 0 {
        let wrong_bump = bump - 1;
        let wrong_seeds = &[b"user_data", user_account.key.as_ref(), &[wrong_bump]];
        
        match Pubkey::create_program_address(wrong_seeds, program_id) {
            Ok(wrong_pda) => msg!("Non-canonical PDA (bump {}): {}", wrong_bump, wrong_pda),
            Err(_) => msg!("Non-canonical bump {} creates on-curve address (invalid)", wrong_bump),
        }
    }
    
    msg!("✓ Basic PDA derivation successful!");
    Ok(())
}

/// Demonstrates user data storage pattern
fn process_user_data(program_id: &Pubkey, accounts: &[AccountInfo]) -> ProgramResult {
    msg!("=== User Data PDA Pattern ===");
    
    if accounts.len() < 2 {
        return Err(ProgramError::NotEnoughAccountKeys);
    }
    
    let user_account = &accounts[0];
    let data_account = &accounts[1];
    
    // Derive expected PDA
    let seeds = &[b"user_profile", user_account.key.as_ref()];
    let (expected_pda, bump) = Pubkey::find_program_address(seeds, program_id);
    
    msg!("User: {}", user_account.key);
    msg!("Expected User Data PDA: {}", expected_pda);
    
    // Verify the passed account is the correct PDA
    if data_account.key != &expected_pda {
        msg!("Error: Provided account does not match expected PDA");
        return Err(ProgramError::InvalidSeeds);
    }
    
    // Verify the PDA belongs to this program
    if data_account.owner != program_id {
        msg!("Error: PDA is not owned by this program");
        return Err(ProgramError::IncorrectProgramId);
    }
    
    msg!("✓ User data PDA verified (bump: {})", bump);
    Ok(())
}

/// Demonstrates program configuration pattern
fn process_program_config(program_id: &Pubkey, accounts: &[AccountInfo]) -> ProgramResult {
    msg!("=== Program Config PDA Pattern ===");
    
    if accounts.is_empty() {
        return Err(ProgramError::NotEnoughAccountKeys);
    }
    
    let config_account = &accounts[0];
    
    // Program config uses static seeds - anyone can find it
    let seeds = &[b"program_config"];
    let (expected_config_pda, bump) = Pubkey::find_program_address(seeds, program_id);
    
    msg!("Program ID: {}", program_id);
    msg!("Expected Config PDA: {}", expected_config_pda);
    msg!("Bump: {}", bump);
    
    // Verify ownership
    if config_account.key != &expected_config_pda {
        return Err(ProgramError::InvalidSeeds);
    }
    
    msg!("✓ Program config PDA verified!");
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[test]
    fn test_find_program_address() {
        let program_id = Pubkey::new_unique();
        let user_key = Pubkey::new_unique();
        
        let seeds = &[b"test", user_key.as_ref()];
        let (pda, bump) = Pubkey::find_program_address(seeds, &program_id);
        
        // Verify PDA is not on curve
        assert!(pda.is_on_curve() == false);
        
        // Verify we can recreate with the bump
        let verify_seeds = &[b"test", user_key.as_ref(), &[bump]];
        let verified = Pubkey::create_program_address(verify_seeds, &program_id).unwrap();
        assert_eq!(pda, verified);
    }
    
    #[test]
    fn test_canonical_bump() {
        let program_id = Pubkey::new_unique();
        let seeds: &[&[u8]] = &[b"config"];
        
        let (_, bump) = Pubkey::find_program_address(seeds, &program_id);
        
        // Canonical bump should be 255 or close to it
        assert!(bump <= 255);
        
        // Verify higher bumps don't work
        for test_bump in (bump + 1)..=255 {
            let test_seeds = &[b"config", &[test_bump]];
            assert!(Pubkey::create_program_address(test_seeds, &program_id).is_err());
        }
    }
}
