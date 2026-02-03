'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, ArrowDown, CheckCircle, XCircle, Hash } from 'lucide-react';

export default function PDAVisualizer() {
  const [step, setStep] = useState(0);

  const steps = [
    {
      title: 'Starting Point',
      description: 'We begin with seeds and a program ID that we want to create a PDA from.',
      visual: (
        <div className="flex flex-col items-center gap-4">
          <div className="p-4 bg-blue-100 rounded-lg w-full text-center">
            <div className="font-mono text-sm">Seeds: [&quot;user_data&quot;, user_pubkey]</div>
          </div>
          <div className="p-4 bg-purple-100 rounded-lg w-full text-center">
            <div className="font-mono text-sm">Program ID: YourProgram...</div>
          </div>
        </div>
      )
    },
    {
      title: 'Adding the Bump',
      description: 'We start with bump = 255 and work our way down until we find a valid off-curve address.',
      visual: (
        <div className="flex flex-col items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-gray-100 rounded-lg text-center">
              <div className="font-mono text-lg font-bold">255</div>
              <div className="text-xs text-muted-foreground">Start here</div>
            </div>
            <ArrowRight className="w-6 h-6 text-muted-foreground" />
            <div className="p-4 bg-gray-100 rounded-lg text-center opacity-50">
              <div className="font-mono text-lg font-bold">254</div>
            </div>
            <span className="text-muted-foreground">...</span>
            <div className="p-4 bg-gray-100 rounded-lg text-center opacity-50">
              <div className="font-mono text-lg font-bold">0</div>
            </div>
          </div>
          <p className="text-sm text-muted-foreground text-center">
            The bump is appended to the seeds before hashing
          </p>
        </div>
      )
    },
    {
      title: 'SHA256 Hashing',
      description: 'We compute SHA256(seeds + bump + program_id) to generate a potential address.',
      visual: (
        <div className="flex flex-col items-center gap-4">
          <div className="p-3 bg-yellow-100 rounded-lg w-full">
            <div className="font-mono text-xs text-center">SHA256</div>
          </div>
          <ArrowDown className="w-6 h-6 text-muted-foreground" />
          <div className="p-4 bg-gray-100 rounded-lg w-full text-center">
            <div className="font-mono text-xs break-all">
              7x8v...9Kj2 (potential address)
            </div>
          </div>
        </div>
      )
    },
    {
      title: 'Curve Check',
      description: 'We check if the address is on the Ed25519 curve. PDAs must be OFF the curve.',
      visual: (
        <div className="flex flex-col items-center gap-4">
          <div className="grid grid-cols-2 gap-4 w-full">
            <div className="p-4 bg-red-50 rounded-lg text-center">
              <XCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
              <div className="font-semibold text-red-700">On Curve</div>
              <div className="text-xs text-muted-foreground">Has private key</div>
              <div className="text-xs text-muted-foreground mt-1">Try next bump</div>
            </div>
            <div className="p-4 bg-green-50 rounded-lg text-center">
              <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
              <div className="font-semibold text-green-700">Off Curve</div>
              <div className="text-xs text-muted-foreground">No private key</div>
              <div className="text-xs text-green-600 mt-1">Valid PDA!</div>
            </div>
          </div>
        </div>
      )
    },
    {
      title: 'Canonical Bump Found',
      description: 'The first valid bump we find (starting from 255) is called the canonical bump.',
      visual: (
        <div className="flex flex-col items-center gap-4">
          <div className="p-6 bg-green-100 rounded-lg w-full text-center border-2 border-green-400">
            <div className="flex items-center justify-center gap-2 mb-3">
              <Hash className="w-6 h-6 text-green-700" />
              <span className="font-bold text-green-700">PDA Generated!</span>
            </div>
            <div className="space-y-2">
              <div className="font-mono text-sm bg-white p-2 rounded">
                Address: 3xKj...9mP2
              </div>
              <div className="font-mono text-sm bg-white p-2 rounded">
                Canonical Bump: 254
              </div>
            </div>
          </div>
        </div>
      )
    }
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>How PDA Derivation Works</CardTitle>
        <CardDescription>
          Visual walkthrough of the Program Derived Address generation process
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Progress indicator */}
          <div className="flex justify-between items-center">
            {steps.map((_, index) => (
              <div
                key={index}
                className={`flex-1 h-2 rounded-full mx-1 ${
                  index <= step ? 'bg-purple-600' : 'bg-gray-200'
                }`}
              />
            ))}
          </div>

          {/* Current step content */}
          <div className="min-h-[300px] flex flex-col">
            <h3 className="text-xl font-semibold mb-2">{steps[step].title}</h3>
            <p className="text-muted-foreground mb-6">{steps[step].description}</p>
            
            <div className="flex-1 flex items-center justify-center">
              {steps[step].visual}
            </div>
          </div>

          {/* Navigation */}
          <div className="flex justify-between pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => setStep(Math.max(0, step - 1))}
              disabled={step === 0}
            >
              Previous
            </Button>
            <span className="text-sm text-muted-foreground py-2">
              Step {step + 1} of {steps.length}
            </span>
            <Button
              onClick={() => setStep(Math.min(steps.length - 1, step + 1))}
              disabled={step === steps.length - 1}
            >
              Next
            </Button>
          </div>
        </div>

        {/* Additional info */}
        <div className="mt-8 p-4 bg-muted rounded-lg">
          <h4 className="font-semibold mb-2">Key Points</h4>
          <ul className="text-sm text-muted-foreground space-y-1 list-disc pl-4">
            <li>PDAs are deterministic - same inputs always produce same output</li>
            <li>Only the canonical bump should be used in production</li>
            <li>Programs can sign for PDAs without a private key</li>
            <li>PDAs are hashmap-like keys for on-chain data</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
