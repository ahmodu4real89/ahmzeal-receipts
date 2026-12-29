// ============================================================
//  SHOP DETAILS — edit this file to change what is printed
//  on every receipt and quotation.
// ============================================================

export const shop = {
  name: 'Ahmzeal Bathroom',
  parentCompany: 'AHMZEAL BUSINESS ENTERPRIZE', // printed as “subsidiary of …” ('' to hide)

  // Put your logo in the "public" folder as logo.png. Set to '' for no logo.
  logo: '/logo.png',

  // Manager's signature (public/signature.png). Set to '' to leave the line blank.
  signature: '/signature.png',

  // Printed under the name
  services: ['Dealers in PPR pipes', 'HENCO fittings', 'Water closets & sanitary wares'],

  address: 'Shop 10, Divine Plaza, Odunade Building Market, Opposite UBA Bank, Lagos',
  phones: ['08030707806', '09018939204'],
  email: 'ahmzealbathroom21@gmail.com',
  regNumber: '3659551', // business registration (BN) number

  // Bank details printed on documents ('' to hide)
  bankName: 'FIDELITY BANK',
  accountName: 'AHMZEAL BUSINESS ENTERPRISE ',
  accountNumber: '5601345168',

  


  color: '#0e7490', // main colour of the receipt
  footer: 'Goods sold in good condition are not returnable',

  receiptPrefix: 'RC-',
  receiptStart: 229, // first receipt number the app will suggest
  quotePrefix: 'QT-',
  quoteStart: 1,
  numberDigits: 6, // 229 → 000229

  quoteValidDays: 7,
}
