import { PesaJet } from '@pesajet/sdk';

// Make sure PESAJET_API_KEY is in your Vercel Environment Variables
export const pesajet = new PesaJet({
  apiKey: process.env.PESAJET_API_KEY!,
  webhookSecret: process.env.PESAJET_WEBHOOK_SECRET || 'dummy_secret',
});