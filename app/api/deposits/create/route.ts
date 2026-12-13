const cleanPhone = phone.replace(/[^\d+]/g, '');

// 👈 ROBUST PROVIDER DETECTION
// Default to MTN, only switch to Airtel if it matches known Airtel prefixes
let provider = 'mtn'; 
if (cleanPhone.includes('70') || cleanPhone.includes('74') || cleanPhone.includes('75')) {
  provider = 'airtel';
}

// Format the phone number for PesaJet (ensure it starts with +256)
let formattedPhone = cleanPhone;
if (!formattedPhone.startsWith('+')) {
  if (formattedPhone.startsWith('0')) {
    formattedPhone = '+256' + formattedPhone.substring(1);
  } else if (formattedPhone.startsWith('256')) {
    formattedPhone = '+' + formattedPhone;
  } else {
    formattedPhone = '+256' + formattedPhone;
  }
}