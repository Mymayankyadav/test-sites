// Small, deliberately restricted math notation shared by preview and server.
// Only these fixed MathML elements and escaped text enter the rendered page.
export const escapeText = s => String(s ?? '').replace(/[&<>"']/g,c=>({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[c]);
const relation = { '<=':'≤', '>=':'≥', '!=':'≠', '->':'→', '=>':'⇒', '-':'−', '*':'·' };
const names = ['sin','cos','tan','lim','sup','inf','min','max','log','ln','det','dim','gcd','mod','rank','tr'];
const atom = (tag, text) => '<' + tag + '>' + escapeText(text) + '</' + tag + '>';
const row = inner => '<mrow>' + inner + '</mrow>';

function expression(text) {
  if (!text.trim()) throw Error('Add a formula between the dollar signs.');
  if (text.length > 420) throw Error('Split long formulas into pieces of at most 420 characters.');
  let i = 0;
  function peek() {
    while (/\s/.test(text[i] || '')) i++;
    return text[i] || '';
  }
  function read(stop, depth) {
    let out = '';
    while (peek() && !stop.includes(peek())) {
      let base = primary(depth);
      let sub = '', sup = '';
      while (peek() === '_' || peek() === '^') {
        const op = text[i++];
        if ((op === '^' && sup) || (op === '_' && sub)) throw Error('Group a repeated power or index inside braces.');
        const arg = primary(depth + 1);
        if (op === '^') sup = arg; else sub = arg;
      }
      if (sub && sup) base = '<msubsup>'+base+sub+sup+'</msubsup>';
      else if (sub) base = '<msub>'+base+sub+'</msub>';
      else if (sup) base = '<msup>'+base+sup+'</msup>';
      out += base;
    }
    if (!out) throw Error('Fill in each part of the formula.');
    return row(out);
  }
  function consume(token, msg) {
    if (peek()!==token) throw Error(msg);
    i++;
  }
  function primary(depth) {
    if (depth>18) throw Error('Split this formula into simpler parts.');
    const c = peek(), rest = text.slice(i);
    if (!c || c==='^' || c==='_') throw Error('Put a base and a value on either side of each ^ or _.');
    if (c==='}') throw Error('Check the braces in the formula.');
    if (c==='{') {
      i++;
      const group = read('}',depth+1);
      consume('}','Close the group with a right brace.');
      return group;
    }
    const fn = /^(frac|sqrt|matrix)\(/.exec(rest);
    if (fn) {
      i += fn[0].length;
      let out;
      if (fn[1]==='sqrt') out = '<msqrt>'+read(')',depth+1)+'</msqrt>';
      else if (fn[1]==='frac') {
        const numerator = read(',)',depth+1);
        consume(',','Write a fraction as frac(top,bottom).');
        out = '<mfrac>'+numerator+read(')',depth+1)+'</mfrac>';
      } else {
        const rows = [];
        do {
          const cells = [read(',;)',depth+1)];
          while (peek()===',') { i++; cells.push(read(',;)',depth+1)); }
          if (rows.length && rows[0].length!==cells.length) throw Error('Use the same number of entries in every row.');
          rows.push(cells);
          if (peek()!==';') break;
          i++;
        } while (true);
        out = row('<mo>(</mo><mtable>' + rows.map(cells =>
          '<mtr>'+cells.map(cell=>'<mtd>'+cell+'</mtd>').join('')+'</mtr>').join('')+'</mtable><mo>)</mo>');
      }
      consume(')','Finish the formula command with a closing parenthesis.');
      return out;
    }
    if (c==='(' && rest.indexOf(')')>0 && rest.indexOf(']')<0 && rest[1]!==')') {
      i++;
      const inside = read(')',depth+1);
      consume(')','Check the parentheses in the formula.');
      return row('<mo>(</mo>'+inside+'<mo>)</mo>');
    }
    const number = /^\d+(?:\.\d+)?/.exec(rest);
    if (number) { i+=number[0].length; return atom('mn',number[0]); }
    const fnName = names.find(name=>rest.startsWith(name) && !/[a-z]/i.test(rest[name.length] || ''));
    if (fnName) { i+=fnName.length; return '<mi mathvariant="normal">'+fnName+'</mi>'; }
    const pair = rest.slice(0,2);
    if (Object.hasOwn(relation,pair)) { i+=2; return atom('mo',relation[pair]); }
    const char = String.fromCodePoint(text.codePointAt(i));
    i+=char.length;
    if (/[\p{L}]/u.test(char)) return atom('mi',char);
    return atom('mo',relation[char] || char);
  }
  return read('',0);
}
export function render(text) {
  const parts = String(text || '').split('$');
  if (parts.length%2!==1) throw Error('Finish the formula with a second dollar sign.');
  return parts.map((part,i)=>{
    if (!(i%2)) return escapeText(part).replace(/\n/g,'<br>');
    return '<span class="formula"><math xmlns="http://www.w3.org/1998/Math/MathML">'+expression(part)+'</math></span>';
  }).join('');
}
export function parse(text) {
  try { return { html:render(text), error:'' }; }
  catch (e) { return { html:escapeText(text), error:e.message }; }
}
export const subjects = { topology:'Topology', algebra:'Algebra', analysis:'Analysis', numbers:'Number theory' };

