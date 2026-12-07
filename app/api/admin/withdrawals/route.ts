if (wd.gateway === 'pesajet' || userCountry === 'UG') {
   const formattedPhone = pesajet.utils.formatPhoneNumber(wd.recipient_phone);
   let provider = pesajet.utils.detectProvider(wd.recipient_phone);
   if (!provider) provider = 'mtn'; 

   await pesajet.payments.create({
     type: 'DISBURSEMENT',
     amount: userNet,
     currency: wd.currency,
     phoneNumber: formattedPhone,
     provider: provider,
     reference: reference,
     description: `Vaseline Withdrawal for ${wd.recipient_name}`,
   });

   // 👈 ADD THIS: Save the reference and set to 'processing' instead of 'completed'
   await supabaseAdmin
     .from('withdrawals')
     .update({ 
       status: 'processing', // Let the webhook finalize it
       meta: { ...wd.meta, payout_reference: reference } 
     })
     .eq('id', withdrawalId);

   console.log('PesaJet Payout initiated');

} else {
   // ... (MarzPay logic)
}