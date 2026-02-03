//! # Associated Token Account Pattern
//! 
//! This example demonstrates how to derive an Associated Token Account (ATA) PDA.
//! ATAs are the standard way to store token balances for a specific wallet and mint.

use solana_program::{
    pubkey::Pubkey,
    program_pack::Pack,
};

/// Derives an Associated Token Account address
/// 
/// Seeds used:
/// - wallet_address: The owner's wallet
/// - token_program_id: Always TOKEN_PROGRAM_ID for ATAs
/// - mint_address: The token mint
/// 
/// Formula: find_program_address([wallet, token_program_id, mint], associated_token_program)
pub fn derive_ata(
    wallet_address: &Pubkey,
    mint_address: &Pubkey,
) -> (Pubkey, u8) {
    let token_program_id = spl_token::id();
    let ata_program_id = spl_associated_token_account::id();
    
    let seeds = &[
        wallet_address.as_ref(),
        token_program_id.as_ref(),
        mint_address.as_ref(),
    ];
    
    Pubkey::find_program_address(seeds, &ata_program_id)
}

/// Example: User's USDC token account
pub fn example_user_usdc_account() {
    // These would be actual pubkeys in production
    let user_wallet = Pubkey::new_unique();
    let usdc_mint = Pubkey::new_unique(); // USDC mint address
    
    let (ata, bump) = derive_ata(&user_wallet, &usdc_mint);
    
    println!("User Wallet: {}", user_wallet);
    println!("USDC Mint: {}", usdc_mint);
    println!("ATA Address: {}", ata);
    println!("Bump: {}", bump);
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[test]
    fn test_ata_derivation() {
        let wallet = Pubkey::new_unique();
        let mint = Pubkey::new_unique();
        
        let (ata1, _) = derive_ata(&wallet, &mint);
        let (ata2, _) = derive_ata(&wallet, &mint);
        
        // Should always derive the same address
        assert_eq!(ata1, ata2);
    }
    
    #[test]
    fn test_different_wallets_different_atas() {
        let wallet1 = Pubkey::new_unique();
        let wallet2 = Pubkey::new_unique();
        let mint = Pubkey::new_unique();
        
        let (ata1, _) = derive_ata(&wallet1, &mint);
        let (ata2, _) = derive_ata(&wallet2, &mint);
        
        // Different wallets should have different ATAs
        assert_ne!(ata1, ata2);
    }
}
