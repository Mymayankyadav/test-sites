// Its ways by hand. open() is a person with a browser of their own; signIn(page, name) goes through the postbox's code; rules({...}) changes the site from outside.
export default async ({ open, code, check, rules }) => {
  const a = await open(''); await a.fill('#mine', 'ravi'); await a.click('#name button'); await a.fill('#digits', await code('ravi')); await a.click('#code button');
  await a.fill('#words', 'Good morning'); await a.click('#write button'); await a.locator('#lines li').first().waitFor();
  check((await a.locator('#lines li').first().innerText()).includes('Good morning'), 'the line stands on the wall');
  await a.reload(); await a.locator('#write').waitFor(); check(true, 'still signed in after a reload');
  const b = await open(''); await b.locator('#lines li').first().waitFor(); check(await b.locator('#name').count() === 1, 'another browser is not signed in, and reads the line');
  await rules({ minutes: 0 }); await a.click('#out'); await a.locator('#name').waitFor(); check(true, 'signed out');
  await rules({ most: 10 }); const d = await b.evaluate(() => town.post('/lines', { words: 'x' })); check(d.status === 401 && d.needSignIn, 'writing asks for a sign-in');
};
