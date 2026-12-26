import type { Lang, Project } from '../engine/model'

// A made-up factory for the demo. Company, figures and supplier values are invented.
export const demoProject = (lang: Lang = 'en'): Project => {
  const tr = lang === 'tr'
  return {
  version: 1,
  installation: { name: 'Marmara Bağlantı ve Profil (demo)', city: 'Gebze, Kocaeli', periodStart: '2026-01-01', periodEnd: '2026-12-31' },
  allocation: 'mass',
  products: [
    { id: 'p-bolts', cn: '7318 15', label: tr ? 'M8-M16 altıgen cıvata' : 'M8 to M16 hex bolts', outputT: 1200 },
    { id: 'p-profiles', cn: '7604 10 90', label: tr ? 'Pencere ve cephe profilleri' : 'Window and facade profiles', outputT: 2400 },
  ],
  precursors: [
    { id: 'm-rod-tr', productId: 'p-bolts', cn: '7213', label: tr ? 'Filmaşin, yerli üretici' : 'Wire rod, Turkish mill', origin: 'TR', consumedT: 700, verified: false },
    {
      id: 'm-rod-cn',
      productId: 'p-bolts',
      cn: '7213',
      label: tr ? 'Filmaşin, ithal' : 'Wire rod, imported',
      origin: 'CN',
      consumedT: 570,
      supplierSEE: 1.9,
      verified: false,
      evidence: tr ? 'Tedarikçi e-postası, henüz doğrulayıcı raporu yok' : 'Supplier email, no verifier report yet',
    },
    {
      id: 'm-billet',
      productId: 'p-profiles',
      cn: '7601',
      label: tr ? 'Alüminyum kütük' : 'Aluminium billet',
      origin: 'AE',
      consumedT: 2520,
      supplierSEE: 1.45,
      verified: true,
      evidence: tr ? 'Tedarikçi sertifikası, 2026 doğrulayıcı raporuyla' : 'Supplier certificate with verifier report for 2026',
    },
  ],
  fuels: [
    { id: 'f-gas', fuelId: 'natural_gas', quantity: 620000, unit: 'Sm3', evidence: tr ? 'Ocak-Aralık gaz faturaları' : 'Gas bills Jan to Dec' },
    { id: 'f-diesel', fuelId: 'diesel', quantity: 18000, unit: 'L', evidence: tr ? 'Forklift ve jeneratör motorini' : 'Forklift and generator diesel' },
  ],
  process: [],
  }
}

// Sample gas bill text used in the demo for the assistant.
export const DEMO_BILL = `İZGAZ DOĞAL GAZ FATURASI
Abone No: 4100-XXXX   Dönem: Kasım 2026
İlk Endeks: 1.245.310   Son Endeks: 1.297.650
Düzeltme Katsayısı: 1,0000
Tüketim Miktarı (Sm3): 52.340
Tüketim (kWh): 549.570,00
Birim Fiyat (TL/Sm3): 14,85
Toplam Tutar: 777.249,00 TL`
