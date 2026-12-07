// Ігрові дані прототипу «Кузня Рифтів».

export type El = 'iron' | 'crystal' | 'ash' | 'ether' | 'bone';
export type Rarity = 0 | 1 | 2 | 3;

export const ELEMENTS: Record<El, { name: string; color: string; prop: string; glyph: string }> = {
  iron: { name: 'Залізо', color: '#ff9f43', prop: 'Міць', glyph: 'M12 3 L21 12 L12 21 L3 12 Z' },
  crystal: { name: 'Кристал', color: '#14f195', prop: 'Щит', glyph: 'M12 2 L19 9 L12 22 L5 9 Z' },
  ash: { name: 'Попіл', color: '#ff4d6d', prop: 'Жар', glyph: 'M12 2 C16 8 20 11 12 22 C4 11 8 8 12 2 Z' },
  ether: { name: 'Ефір', color: '#9945ff', prop: 'Удача', glyph: 'M12 2 A10 10 0 1 0 12.01 2 M12 7 A5 5 0 1 1 11.99 7' },
  bone: { name: 'Кістка рифту', color: '#e8e2cf', prop: 'Швидкість', glyph: 'M6 4 L18 4 L14 12 L18 20 L6 20 L10 12 Z' },
};

export const RARITY = ['Звичайний', 'Рідкісний', 'Епічний', 'Легендарний'] as const;
export const RARITY_COLOR = ['#8a8f98', '#3fb6ff', '#c06bff', '#ffd166'];

export interface Recipe {
  key: string; // відсортовані стихії через +
  name: string;
  slot: 'зброя' | 'броня' | 'амулет';
  base: number;
}

const k = (...e: El[]) => [...e].sort().join('+');

export const RECIPES: Recipe[] = [
  { key: k('iron', 'ash'), name: 'Клинок жару', slot: 'зброя', base: 12 },
  { key: k('iron', 'crystal'), name: 'Щит відлуння', slot: 'броня', base: 11 },
  { key: k('ether', 'crystal'), name: 'Амулет сигналу', slot: 'амулет', base: 10 },
  { key: k('bone', 'ash'), name: 'Маска попелу', slot: 'броня', base: 13 },
  { key: k('ash', 'ether'), name: 'Неоновий кинджал', slot: 'зброя', base: 14 },
  { key: k('iron', 'bone'), name: 'Кістяна кіраса', slot: 'броня', base: 15 },
  { key: k('iron', 'iron', 'ether'), name: 'Рунний молот', slot: 'зброя', base: 20 },
  { key: k('crystal', 'ether', 'bone'), name: 'Око рифту', slot: 'амулет', base: 22 },
  { key: k('crystal', 'crystal', 'ash'), name: 'Призма бурі', slot: 'амулет', base: 21 },
  { key: k('bone', 'bone', 'iron'), name: 'Хребет титана', slot: 'броня', base: 24 },
  { key: k('ether', 'ether', 'bone', 'ash'), name: 'Вінець пустки', slot: 'амулет', base: 32 },
  { key: k('iron', 'ash', 'crystal', 'ether'), name: 'Серцеріз', slot: 'зброя', base: 34 },
];

export const recipeKey = (els: El[]) => k(...els);

export interface Rift {
  id: string;
  name: string;
  lore: string;
  els: El[];
  seconds: number; // у прототипі — секунди, у грі — години
  minPower: number;
}

export const RIFTS: Rift[] = [
  { id: 'rust', name: 'Іржаві Пустки', lore: 'Розбиті вежі, де ще жевріє залізо.', els: ['iron', 'ash'], seconds: 15, minPower: 0 },
  { id: 'prism', name: 'Кришталевий Розлом', lore: 'Небо тут тріснуло, як скло, і світиться зеленим.', els: ['crystal', 'ether'], seconds: 40, minPower: 40 },
  { id: 'spire', name: 'Кістяний Шпиль', lore: 'Хребет мертвого титана, що пронизує хмари.', els: ['bone', 'ether', 'ash'], seconds: 90, minPower: 90 },
];

export type HeroClass = 'smith' | 'hacker' | 'hunter' | 'oracle' | 'warden';

export const CLASSES: Record<HeroClass, { name: string; color: string }> = {
  smith: { name: 'Коваль', color: '#ff9f43' },
  hacker: { name: 'Рунний хакер', color: '#14f195' },
  hunter: { name: 'Мисливець рифтів', color: '#ff4d6d' },
  oracle: { name: 'Оракул', color: '#9945ff' },
  warden: { name: 'Вартовий', color: '#e8e2cf' },
};

export const HERO_NAMES: Record<HeroClass, string[]> = {
  smith: ['Ірта Попеляста', 'Бор Ковадло', 'Сельма Іскра'],
  hacker: ['Вен Сигнал', 'Ліра Нуль', 'Дакс Шифр'],
  hunter: ['Мара Кістяна', 'Ґрім Тінь', 'Яра Розлом'],
  oracle: ['Еос Відлуння', 'Нікта Пустка', 'Ольх Провидець'],
  warden: ['Тор Мур', 'Агна Брама', 'Кейл Щит'],
};

// Шанси сундука — публікуються і фіксуються в контракті.
export const CHEST_ODDS = { hero: [60, 28, 10, 2], recipeScroll: 15 };
export const TOTAL_CHESTS = 10_000;
export const TOTAL_KEYS = 10_000;
export const KEY_LIMIT_PER_WALLET = 10;
