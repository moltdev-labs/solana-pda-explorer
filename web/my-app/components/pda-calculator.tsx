'use client';

import React, { useState, useCallback } from 'react';
import { PublicKey } from '@solana/web3.js';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calculator, Info, AlertTriangle, CheckCircle, Hash, Key } from 'lucide-react';

interface SeedInput {
  id: string;
  type: 'string' | 'pubkey' | 'bytes';
  value: string;
}

interface DerivationStep {
  bump: number;
  pda: string;
  valid: boolean;
  isCanonical: boolean;
}

export default function PDACalculator() {
  const [programId, setProgramId] = useState('11111111111111111111111111111111');
  const [seeds, setSeeds] = useState<SeedInput[]>([
    { id: '1', type: 'string', value: 'user_data' }
  ]);
  const [result, setResult] = useState<{
    pda: string;
    bump: number;
    steps: DerivationStep[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const addSeed = () => {
    setSeeds([...seeds, { id: Date.now().toString(), type: 'string', value: '' }]);
  };

  const removeSeed = (id: string) => {
    setSeeds(seeds.filter(s => s.id !== id));
  };

  const updateSeed = (id: string, field: keyof SeedInput, value: string) => {
    setSeeds(seeds.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const derivePDA = useCallback(() => {
    setError(null);
    setResult(null);

    try {
      // Validate program ID
      let programPubkey: PublicKey;
      try {
        programPubkey = new PublicKey(programId);
      } catch {
        throw new Error('Invalid Program ID');
      }

      // Build seeds buffer
      const seedBuffers: Buffer[] = [];
      for (const seed of seeds) {
        if (!seed.value.trim()) continue;
        
        if (seed.type === 'string') {
          seedBuffers.push(Buffer.from(seed.value));
        } else if (seed.type === 'pubkey') {
          try {
            seedBuffers.push(new PublicKey(seed.value).toBuffer());
          } catch {
            throw new Error(`Invalid pubkey in seed: ${seed.value}`);
          }
        } else if (seed.type === 'bytes') {
          try {
            const hex = seed.value.replace(/^0x/, '');
            seedBuffers.push(Buffer.from(hex, 'hex'));
          } catch {
            throw new Error(`Invalid bytes in seed: ${seed.value}`);
          }
        }
      }

      // Find PDA with all bumps
      const steps: DerivationStep[] = [];
      let canonicalFound = false;
      
      for (let bump = 255; bump >= 0; bump--) {
        try {
          const seedsWithBump = [...seedBuffers, Buffer.from([bump])];
          const pda = PublicKey.createProgramAddressSync(
            seedsWithBump,
            programPubkey
          );
          
          const isCanonical = !canonicalFound;
          if (isCanonical) canonicalFound = true;
          
          steps.push({
            bump,
            pda: pda.toBase58(),
            valid: true,
            isCanonical
          });
        } catch {
          steps.push({
            bump,
            pda: 'On-curve (invalid)',
            valid: false,
            isCanonical: false
          });
        }
      }

      // Find canonical bump
      const canonicalStep = steps.find(s => s.isCanonical);
      if (!canonicalStep) {
        throw new Error('No valid PDA found with any bump');
      }

      setResult({
        pda: canonicalStep.pda,
        bump: canonicalStep.bump,
        steps: steps.slice(0, 20) // Show first 20 attempts
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    }
  }, [programId, seeds]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="w-5 h-5" />
            PDA Calculator
          </CardTitle>
          <CardDescription>
            Derive Program Derived Addresses with visual step-by-step explanation
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Program ID</label>
            <Input
              value={programId}
              onChange={(e) => setProgramId(e.target.value)}
              placeholder="Enter program ID (e.g., 11111111111111111111111111111111)"
            />
          </div>

          <div className="space-y-3">
            <label className="text-sm font-medium">Seeds</label>
            {seeds.map((seed) => (
              <div key={seed.id} className="flex gap-2 items-start">
                <select
                  value={seed.type}
                  onChange={(e) => updateSeed(seed.id, 'type', e.target.value)}
                  className="px-3 py-2 border rounded-md text-sm bg-background"
                >
                  <option value="string">String</option>
                  <option value="pubkey">Pubkey</option>
                  <option value="bytes">Bytes</option>
                </select>
                <Input
                  value={seed.value}
                  onChange={(e) => updateSeed(seed.id, 'value', e.target.value)}
                  placeholder={
                    seed.type === 'string' ? 'Enter string...' :
                    seed.type === 'pubkey' ? 'Enter pubkey...' :
                    'Enter hex bytes...'
                  }
                  className="flex-1"
                />
                {seeds.length > 1 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => removeSeed(seed.id)}
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
            <Button variant="outline" onClick={addSeed} className="w-full">
              + Add Seed
            </Button>
          </div>

          <Button onClick={derivePDA} className="w-full">
            Derive PDA
          </Button>

          {error && (
            <div className="p-3 bg-red-50 text-red-700 rounded-md flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              {error}
            </div>
          )}

          {result && (
            <div className="space-y-4 pt-4 border-t">
              <div className="p-4 bg-green-50 rounded-lg">
                <div className="flex items-center gap-2 text-green-700 mb-2">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-semibold">PDA Found!</span>
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Address:</span>
                    <code className="text-xs bg-white px-2 py-1 rounded">{result.pda}</code>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Canonical Bump:</span>
                    <span className="font-mono font-bold">{result.bump}</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium mb-3">Derivation Steps</h4>
                <div className="space-y-1 max-h-64 overflow-y-auto">
                  {result.steps.map((step) => (
                    <div
                      key={step.bump}
                      className={`flex items-center justify-between p-2 rounded text-sm ${
                        step.isCanonical
                          ? 'bg-green-100 border border-green-300'
                          : step.valid
                          ? 'bg-blue-50'
                          : 'bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs w-12">Bump {step.bump}</span>
                        {step.isCanonical && (
                          <span className="text-xs bg-green-600 text-white px-2 py-0.5 rounded">
                            CANONICAL
                          </span>
                        )}
                      </div>
                      <code className={`text-xs truncate max-w-[200px] ${
                        step.valid ? 'text-foreground' : 'text-muted-foreground'
                      }`}>
                        {step.pda}
                      </code>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="info" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="info">
            <Info className="w-4 h-4 mr-2" />
            About PDAs
          </TabsTrigger>
          <TabsTrigger value="patterns">
            <Hash className="w-4 h-4 mr-2" />
            Common Patterns
          </TabsTrigger>
          <TabsTrigger value="security">
            <Key className="w-4 h-4 mr-2" />
            Security
          </TabsTrigger>
        </TabsList>

        <TabsContent value="info" className="mt-4">
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div>
                <h3 className="font-semibold mb-2">What is a PDA?</h3>
                <p className="text-sm text-muted-foreground">
                  A Program Derived Address (PDA) is a special address on Solana that is 
                  deterministically generated from seeds and a program ID. Unlike regular 
                  addresses, PDAs are off the Ed25519 curve and have no private key.
                </p>
              </div>
              <div>
                <h3 className="font-semibold mb-2">Why Use PDAs?</h3>
                <ul className="text-sm text-muted-foreground space-y-1 list-disc pl-4">
                  <li>Deterministic address generation</li>
                  <li>Programs can sign transactions for PDAs</li>
                  <li>Create hashmap-like structures on-chain</li>
                  <li>No private key management required</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mb-2">The Bump Seed</h3>
                <p className="text-sm text-muted-foreground">
                  A bump is a byte value (0-255) appended to seeds to find a valid off-curve 
                  address. The canonical bump is the first valid one found when iterating 
                  from 255 down to 0.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="patterns" className="mt-4">
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="p-3 bg-muted rounded-lg">
                <h4 className="font-mono text-sm font-semibold mb-1">User Data</h4>
                <code className="text-xs text-muted-foreground">
                  seeds = [&quot;user&quot;, user_pubkey.as_ref()]
                </code>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <h4 className="font-mono text-sm font-semibold mb-1">Program Config</h4>
                <code className="text-xs text-muted-foreground">
                  seeds = [&quot;config&quot;]
                </code>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <h4 className="font-mono text-sm font-semibold mb-1">Associated Token</h4>
                <code className="text-xs text-muted-foreground">
                  seeds = [wallet.as_ref(), token_program.as_ref(), mint.as_ref()]
                </code>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <h4 className="font-mono text-sm font-semibold mb-1">Escrow</h4>
                <code className="text-xs text-muted-foreground">
                  seeds = [&quot;escrow&quot;, initializer.as_ref(), trade_id.as_ref()]
                </code>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="mt-4">
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div>
                <h3 className="font-semibold mb-2 text-red-600">Always Use Canonical Bump</h3>
                <p className="text-sm text-muted-foreground">
                  Multiple bump values can produce valid PDAs. Always use the canonical 
                  (highest valid) bump to prevent unexpected account collisions.
                </p>
              </div>
              <div>
                <h3 className="font-semibold mb-2">Validate All Seeds</h3>
                <p className="text-sm text-muted-foreground">
                  When a PDA is passed to your program, verify it was derived with the 
                  expected seeds. Never trust user-provided PDAs without validation.
                </p>
              </div>
              <div>
                <h3 className="font-semibold mb-2">Domain Prefixes</h3>
                <p className="text-sm text-muted-foreground">
                  Use descriptive string prefixes to prevent seed collisions between 
                  different account types in your program.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
