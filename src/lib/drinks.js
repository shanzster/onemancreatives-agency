// The brew station's menu. Shared by the Brew view (the cups you pick from) and the 3D mug (what ends up in it).
export const DRINKS = [
  { id: 'iced-latte', name: 'iced latte', blurb: 'the default. milky, cold, dependable.', colour: '#b9875a', ice: true, hot: false, marsh: false },
  { id: 'americano', name: 'americano', blurb: 'black. for invoice days.', colour: '#3a2412', ice: false, hot: true, marsh: false },
  { id: 'matcha', name: 'iced matcha', blurb: 'green, calm, slightly smug.', colour: '#8fbf8a', ice: true, hot: false, marsh: false },
  { id: 'ube', name: 'ube latte', blurb: 'purple. very content-creator of you.', colour: '#8e6bb3', ice: true, hot: false, marsh: false },
  { id: 'choco', name: 'hot choco', blurb: 'with marshmallows. no work gets done.', colour: '#5a3620', ice: false, hot: true, marsh: true },
  { id: 'strawberry', name: 'strawberry milk', blurb: 'pink. for the feed.', colour: '#f0a9bf', ice: true, hot: false, marsh: false },
];
export const drinkById = (id) => DRINKS.find((d) => d.id === id) || DRINKS[0];
