// Couleurs et mesures de Dalon. Tout l'habillage de l'appli part d'ici.
export const C = {
  bg: '#FFFFFF',
  soft: '#FBF5F6',
  ink: '#1D1222',
  muted: '#75687A',
  line: '#EFE6EA',
  grenat: '#B3174B',
  grenatInk: '#9C1040',
  violet: '#6A3ACB',
  coral: '#FF7A59',
  gold: '#C8922B',
  letchi: '#FCE9EF',
  lilas: '#F0EAFD',
  ok: '#1F6B4F',
  warn: '#8A5A00',
  bad: '#A3261F',
};

export const R = { sm: 14, md: 20, lg: 26, pill: 999 };

export const TINTS = ['#FDE7EE', '#EFE7FD', '#FFE9DF', '#FFF1D6', '#E9E4FB'];

export const CATS = ['Streetwear', 'Baskets', 'Bijoux', 'Robes', 'Sacs', 'Accessoires', 'Enfants'];
export const CONDS = ['Neuf', 'Comme neuf', 'Très bon état', 'Bon état', 'Satisfaisant'];
export const SIZES = ['XS', 'S', 'M', 'L', 'XL', '36', '38', '40', '42', '44', 'Unique'];

export const BASSINS: Record<string, string[]> = {
  Sud: ['Saint-Pierre', 'Le Tampon', 'Saint-Louis', 'Petite-Île', 'Saint-Joseph', "L'Étang-Salé"],
  Ouest: ['Saint-Paul', 'Saint-Leu', 'Le Port', 'La Possession'],
  Nord: ['Saint-Denis', 'Sainte-Marie', 'Sainte-Suzanne'],
  Est: ['Saint-André', 'Saint-Benoît', 'Bras-Panon'],
};
export const TOWNS = Object.values(BASSINS).flat();
export const bassinOf = (town: string) =>
  Object.keys(BASSINS).find((b) => BASSINS[b].includes(town)) ?? 'Sud';

export const MODES = [
  { id: 'main', label: 'Main propre sécurisée', desc: 'Vous vous retrouvez. Le vendeur est payé quand tu lui donnes ton code.', cost: 0 },
  { id: 'relais', label: 'Point Dalon', desc: 'Dépôt et retrait dans un commerce partenaire.', cost: 2.5 },
  { id: 'poste', label: 'Colissimo', desc: 'Livré dans ta boîte aux lettres en 2 jours, avec suivi.', cost: 5.49 },
] as const;

export const eur = (n: number) => `${(Math.round(n * 100) / 100).toFixed(2).replace('.', ',')} €`;
// Frais payés par l'acheteur : 5 % + 0,70 €. Le vendeur reçoit 100 % de son prix.
export const fee = (price: number) => Math.round((price * 0.05 + 0.7) * 100) / 100;
