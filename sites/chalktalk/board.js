// Fixed, fictional classroom discussions. Each row holds a topic, title,
// question, answer and one clarifying comment. The first question is newest.
const lessons = [
  ['open sets', 'Does removing one point leave an interval open?',
   'I start with $(0,1)$ in the real line and remove $frac(1,2)$. Why are points very close to the gap still interior points?',
   'Write what remains as $(0,frac(1,2))∪(frac(1,2),1)$. Both pieces are open intervals. Their union is open.\n\nMore directly, take any remaining point $x$. Its distances to $0$, $frac(1,2)$ and $1$ are all positive. Half the smallest distance gives a radius that avoids the gap and both endpoints.',
   'The radius depends on the point. There is no need for one radius that works everywhere.'],
  ['matrices', 'Can we collect 120 different projections?',
   'For a drawing exercise I need orthogonal projections onto different lines through the origin in $ℝ^2$. Can you give a rational matrix $P$ for one such line and explain why it works? Please use a new line in each answer.',
   '', 'A line is unchanged if its direction vector is multiplied by a nonzero scalar.'],
  ['sequences', 'How can I squeeze a sequence to zero?',
   'For integers $n≥1$, set $a_n=frac(n,n^2+1)$. Can I show $a_n→0$ without using derivatives?',
   'The denominator is at least $n^2$, and the numerator is positive. Hence $0≤a_n≤frac(1,n)$. Both outer sequences tend to zero, so the squeeze theorem gives the result.',
   'For a direct estimate, take any integer $N>frac(1,ε)$ when $ε>0$.'],
  ['divisibility', 'Why is the gap between consecutive squares odd?',
   'The gaps between square numbers seem to grow by two each time. Is there one formula that explains both patterns?',
   'Expand $(n+1)^2-n^2=2n+1$. That is odd for every integer $n$. Replacing $n$ by $n+1$ increases this expression by exactly two.',
   'Geometrically, the new edge has two arms of length $n$ and one corner square.'],
  ['compactness', 'Is a finite union of compact sets compact?',
   'Suppose $A$ and $B$ are compact subsets of the same topological space. How do I find a finite subcover of $A∪B$?',
   'Take an arbitrary cover of the union by ambient open sets. It covers each piece separately. Choose a finite subcover of $A$ and one of $B$. Together those two finite lists cover the union.\n\nRepeating the argument proves the claim for any finite number of compact sets.',
   'No separation axiom was used in that proof.'],
  ['linear maps', 'Why does the zero vector go to zero?',
   'Let $T:V→W$ be linear. Can we prove $T(0)=0$ using additivity alone?',
   'Yes. Additivity gives $T(0)=T(0+0)=T(0)+T(0)$. Subtract $T(0)$ in the target vector space to get $0=T(0)$.',
   'In fact the same argument works for any homomorphism of additive groups.'],
  ['derivatives', 'Where does the absolute value lose its derivative?',
   'For $f(x)=|x|$, the graph has a corner at zero. How does that show up in the definition of a derivative?',
   'At zero the difference quotient is $frac(|h|,h)$ for $h≠0$. On the right it is $1$. On the left it is $-1$. The one-sided limits differ, so the derivative at zero does not exist.\n\nAway from zero the function is locally linear.',
   'The function is still continuous at the corner.'],
  ['counting', 'How many trailing zeros are in thirty factorial?',
   'I want to count the final zeros of $30!$ in base ten without multiplying everything out.',
   'Each trailing zero needs one factor of two and one factor of five. There are at least fifteen factors of two from the even numbers alone. The six multiples of five give six fives, and $25$ gives one extra. No term contributes three fives. Thus there are seven zeros.',
   'Counting only the multiples of five misses that second five in $25$.'],
  ['connectedness', 'Can a continuous image break into two pieces?',
   'If $X$ is connected and $f:X→Y$ is continuous, must the image $f(X)$ also be connected?',
   'Suppose the image were the disjoint union of two nonempty relatively open sets. Their preimages would be open in $X$, disjoint and nonempty, and would cover $X$. That would disconnect $X$.',
   'One has to use the topology on the image, even when the whole target is much larger.'],
  ['polynomials', 'How do I find the remainder from one value?',
   'If $p(x)=x^3-4x+6$, what is the remainder on division by $x-2$?',
   'Write $p(x)=(x-2)q(x)+r$ with $r$ constant. Evaluate at $2$. This gives $r=p(2)=8-8+6=6$.',
   'Here the quotient is $x^2+2x$.'],
  ['integrals', 'What is the area under a straight line?',
   'Can I evaluate $∫_0^2 (3x+1) dx$ both from a picture and by an antiderivative?',
   'The endpoint heights are $1$ and $7$. The trapezoid has width $2$ and average height $4$, so its area is $8$.\n\nAn antiderivative is $frac(3,2)x^2+x$. Its values at the endpoints are $8$ and $0$.',
   'The integrand is positive here, so the signed integral agrees with geometric area.'],
  ['divisibility', 'Why is the sum of three consecutive integers divisible by three?',
   'I can check examples by hand. How do I cover negative integers as well?',
   'Call the middle integer $m$. The sum is $(m-1)+m+(m+1)=3m$. This is a multiple of three for every integer $m$, including negative values and zero.',
   'This centring trick works for any odd number of consecutive terms.'],
  ['metric spaces', 'Can a singleton be an open ball?',
   'I am using the discrete metric, with distance $1$ between any distinct points. What is the open ball of radius $frac(1,2)$ about $x$?',
   'All other points are at distance $1$ from $x$. Only the centre lies inside the ball. Thus every singleton is open. Every subset is a union of these open sets.',
   'The open ball of radius $1$ is also just the centre because the inequality is strict.'],
  ['matrices', 'Does the product of two nonzero matrices have to be nonzero?',
   'Can you show what happens with two simple real square matrices of size two?',
   'Take $A=matrix(1,0;0,0)$ and $B=matrix(0,0;0,1)$. The image of $B$ is the vertical axis, which $A$ sends to zero. Thus $AB=0$ although neither matrix is zero.',
   'In this example $BA$ also vanishes.'],
  ['series', 'Why do these fractions telescope?',
   'How do I sum $∑_{k=1}^{n} frac(1,k(k+1))$ for a positive integer $n$?',
   'Use $frac(1,k(k+1))=frac(1,k)-frac(1,k+1)$. All the inner terms cancel in the finite sum. The first positive term and final negative term give $1-frac(1,n+1)$.',
   'Letting $n$ grow gives an infinite sum of $1$.'],
  ['counting', 'When is a triangular number even?',
   'For $n≥1$ I set $T_n=frac(n(n+1),2)$. Can we read its parity from the position $n$?',
   'Exactly one of $n$ and $n+1$ is even. The triangle number is even precisely when the even factor is divisible by four. This happens when $n$ leaves remainder $0$ or $3$ on division by four.',
   'The first four triangular numbers have parities odd, odd, even and even.'],
  ['subspaces', 'How can a half-open interval be open in a subspace?',
   'Consider $X=[0,1]$ with the subspace topology from the real line. Is $[0,frac(1,2))$ open in $X$?',
   'Yes. Intersect the ambient open interval $(-1,frac(1,2))$ with $X$. The intersection is exactly $[0,frac(1,2))$. This is the definition of a relatively open subset.',
   'The left endpoint remains because the ambient interval extends to the left of zero.'],
  ['vectors', 'Can two independent vectors span a plane?',
   'In the real coordinate plane, do $u=(1,1)$ and $v=(1,-1)$ form a basis? How would I express an arbitrary pair?',
   'For $(x,y)$ choose $a=frac(x+y,2)$ and $b=frac(x-y,2)$. Then $au+bv=(x,y)$. Solving the two coordinate equations forces those coefficients, so the expression is unique. That is the basis property.',
   'As a check, the two column vectors give determinant $-2$.'],
  ['continuity', 'Why is the square function uniformly continuous on a bounded interval?',
   'Can we choose one distance bound for all $x,y$ in $[-3,3]$ when $f(x)=x^2$?',
   'Factor the difference. We have $|x^2-y^2|=|x-y||x+y|≤6|x-y|$. For any $ε>0$ take $δ=frac(ε,6)$. Whenever $|x-y|<δ$, the output difference is less than $ε$.',
   'Bounding the sum of the inputs is where we use the interval restriction.'],
  ['remainders', 'What remainder can a square leave on division by four?',
   'I see remainders zero and one in my examples. Is that the complete list?',
   'An even integer $2m$ has square $4m^2$. An odd integer $2m+1$ has square $4m(m+1)+1$. These two cases cover all integers, and both remainders occur.',
   'Zero and one themselves give examples of the two possibilities.'],
  ['open sets', 'What can go wrong with an infinite intersection of open sets?',
   'In the usual real line, what is the intersection of all $(-frac(1,n),frac(1,n))$ for integers $n≥1$?',
   'Zero belongs to every interval. For $x≠0$, choose an integer $n>frac(1,|x|)$. Then $x$ is outside the corresponding interval. The intersection is the singleton at zero, which is not open in the real line.',
   'The topology axioms only require finite intersections of open sets to be open.'],
  ['groups', 'Can a group have two identity elements?',
   'Suppose both $e$ and $f$ behave as two-sided identities in a group. How can I show that they coincide?',
   'Look at $ef$. Using the left identity property of $e$ gives $ef=f$. Using the right identity property of $f$ gives $ef=e$. Therefore $e=f$.',
   'Neither inverses nor associativity are needed for this particular step.'],
  ['sequences', 'Does a convergent sequence have a unique limit?',
   'Suppose a real sequence tends to both $a$ and $b$. Why must $a=b$?',
   'If $a≠b$, put $ε=frac(|a-b|,3)$. For large enough $n$ both distances from $x_n$ to the two proposed limits are smaller than $ε$. The triangle inequality gives $|a-b|<2ε$, an impossibility.',
   'Take the larger of the two threshold indices to make both bounds hold.'],
  ['sums', 'How does a row of odd numbers build a square?',
   'What is the sum of the first $n$ positive odd integers? I would like a short algebraic proof.',
   'For $k≥1$, $2k-1=k^2-(k-1)^2$. Add these equalities for $k$ from $1$ to $n$. The differences telescope and leave $n^2$.',
   'Each term can also be drawn as a new border around the previous square.'],
  ['continuity', 'Why is a constant map always continuous?',
   'Does a constant function between topological spaces require any assumptions on the target topology?',
   'No extra assumptions are needed. For any open set in the target, the inverse image is the entire domain if the set contains the constant value and is empty otherwise. Both are open in every topology.',
   'Only inverse images of open sets enter the definition.'],
  ['polynomials', 'Can a quadratic have only one distinct real root?',
   'Consider $p(x)=x^2-6x+9$. How do I see both the root and its multiplicity?',
   'Complete the square to get $p(x)=(x-3)^2$. The only root is $3$. The factor $x-3$ appears exactly twice, so its multiplicity is two.',
   'The graph touches the horizontal axis at its minimum.'],
  ['derivatives', 'Can a function have derivative zero everywhere without being constant?',
   'Assume $f$ is differentiable on an open interval and $f′(x)=0$ at every point there. Does $f$ have to be constant?',
   'Yes. Choose $a<b$ in the interval. The mean value theorem gives a point $c$ between them with $f(b)-f(a)=f′(c)(b-a)=0$. Any two values agree.',
   'The interval matters. On two disjoint open intervals one can choose different constants.'],
  ['divisibility', 'Can I test divisibility by nine using the digits?',
   'Why does adding the digits of a nonnegative base-ten integer preserve its remainder on division by nine?',
   'Each power of ten has remainder one on division by nine. This follows by multiplying repeatedly by $10=9+1$. Hence each digit contributes the same remainder as that digit times its place value. Adding gives the claim.',
   'The same reasoning in base ten also works with three.'],
  ['closure', 'What is the closure of an open interval?',
   'For the interval $(2,5)$ in the real line, how can I use neighbourhoods to identify its closure?',
   'Every point between the endpoints belongs to the set. Every neighbourhood of either endpoint meets the interval. A point strictly outside $[2,5]$ has a positive distance from it and hence a neighbourhood disjoint from it. The closure is $[2,5]$.',
   'The two added endpoints are precisely the boundary.'],
  ['vectors', 'Is the set of vectors with coordinates summing to one a subspace?',
   'Take all $(x,y)$ in $ℝ^2$ satisfying $x+y=1$. The set is a straight line. Does that make it a vector subspace?',
   'No. A subspace contains the zero vector. Here the zero vector gives $0+0=0$, which fails the required equation. This is a translated line.',
   'Replacing the right side by zero does give a subspace.'],
  ['series', 'What is the sum of a shrinking geometric series?',
   'For the series with first term $1$ and ratio $frac(1,3)$, how can I justify the infinite sum?',
   'Write $S_n=∑_{k=0}^{n} (frac(1,3))^k$. Subtracting one third of the sum leaves $frac(2,3)S_n=1-(frac(1,3))^{n+1}$. The last power tends to zero. Therefore the limit of the sums is $frac(3,2)$.',
   'It is safer to subtract the finite sums first and then take a limit.'],
  ['digits', 'What happens when I reverse two digits?',
   'Why is the difference between a two-digit decimal number and its reversal always divisible by nine? Allow a leading zero after reversing.',
   'With digits $a,b$ the difference is $(10a+b)-(10b+a)=9(a-b)$. This is divisible by nine even when it is negative.',
   'If the digits are the same, the difference is zero.'],
  ['bases', 'Are intervals with rational endpoints enough?',
   'Can the open intervals with rational endpoints form a basis for the usual topology on the real line?',
   'Take any point of an open set. There is an open interval about the point contained in that set. Density of the rationals lets us choose one rational between the left endpoint and the point, and another between the point and the right endpoint. The smaller interval does the job.',
   'There are only countably many ordered pairs of rational numbers.'],
  ['linear maps', 'What is the kernel of a coordinate projection?',
   'Let $T:ℝ^3→ℝ^2$ send $(x,y,z)$ to $(x,z)$. Which vectors land at zero?',
   'The first and third coordinates must vanish. The middle coordinate can be any real number. So the kernel is the line spanned by $(0,1,0)$ and has dimension one.',
   'The map is also onto, as the middle coordinate can simply be set to zero.'],
  ['bounds', 'Can a set have a supremum without a maximum?',
   'In the real line let $S=(0,1)$. How do I show that $1$ is the least upper bound but is not a maximum?',
   'One is an upper bound. If $0≤b<1$, the point $frac(b+1,2)$ is in the set and greater than $b$. A negative number cannot be an upper bound either. Thus the supremum is $1$. It lies outside the set, so there is no maximum.',
   'Any proposed maximum inside the interval can be beaten by taking its midpoint with one.'],
  ['sums', 'When does a row of consecutive integers average to an integer?',
   'I want the arithmetic mean of a nonempty finite row of consecutive integers to be an integer. Does the length alone decide this?',
   'Yes. For a row starting at $a$ with length $n$, the first and last terms average to $a+frac(n-1,2)$. Pairing terms from opposite ends shows this is also the mean of the whole row. It is integral exactly when $n$ is odd.',
   'With even length the mean falls halfway between the two middle entries.'],
  ['connectedness', 'Why is the union of two intersecting connected sets connected?',
   'If $A$ and $B$ are connected subsets and $A∩B≠∅$, can we prove their union is connected directly?',
   'In any proposed separation of the union, connectedness forces $A$ to lie on one side. The same holds for $B$. A common point forces the same side for both. The other side must be empty, so no separation exists.',
   'A chain of finitely many connected sets with consecutive overlaps works by induction.'],
  ['matrices', 'How can I undo a shear?',
   'The linear map takes $(x,y)$ to $(x+2y,y)$. Is the inverse also a shear?',
   'Yes. The second coordinate never changes, so subtract twice that coordinate from the first. The inverse sends $(u,v)$ to $(u-2v,v)$. Composing in either order gives the identity.',
   'The corresponding inverse matrix is $matrix(1,-2;0,1)$.'],
  ['integrals', 'Why does an odd function integrate to zero on a symmetric interval?',
   'Assume $f$ is continuous on $[-a,a]$, with $a>0$, and satisfies $f(-x)=-f(x)$. What happens to its integral?',
   'Split the integral at zero. In the negative half put $u=-x$. This gives $∫_{-a}^{0} f(x) dx=∫_0^a f(-u) du$. Oddness makes this the negative of the positive half, so their sum is zero.',
   'The statement is about the signed integral. The area between the curve and the axis can be positive.'],
  ['counting', 'How many positive factors does a perfect square have?',
   'Can I tell that a positive integer is a square just from the parity of the number of its positive divisors?',
   'Pair each positive divisor $d$ of $n$ with $frac(n,d)$. This pairing reverses itself. A divisor is paired with itself precisely when $d^2=n$. There is exactly one such positive divisor for a square and none otherwise. So the count is odd precisely for squares.',
   'The number one has one positive divisor, as the rule predicts.']
];

const firstNames = ['Mira','Kabir','Anya','Dev','Leena','Kiran','Uma','Neil','Jaya','Rohan','Fariha','Ishaan'];
const surnames = ['Sahni','Iyer','Kapoor','Das','Rao','Bose','Kale','Nair','Gill','Sen'];
export const names = firstNames.flatMap((_,i)=>surnames.map((last,j)=>
  firstNames[(i+j*7)%firstNames.length]+' '+last));
export const displayName = id => id.startsWith('@') ? id.slice(1) : names[Number(id.slice(1))] || 'Guest';
const topics = ['topology','algebra','analysis','numbers'];
const moment = Date.parse('2026-12-28T16:20:00+05:30');
const minute = 60000;

// Every primitive direction below lies in the first quadrant. Distinct
// primitive pairs cannot be positive scalar multiples, so the lines differ.
export function directions() {
  const result = [];
  for (let level=1;result.length<120;level++) {
    for (let a=0;a<=level && result.length<120;a++) {
      const b = level-a;
      if (!a && b!==1 || !b && a!==1) continue;
      let primitive = true;
      for (let factor=2;factor<=Math.min(a,b);factor++)
        if (a%factor===0 && b%factor===0) primitive = false;
      if (primitive) result.push([a,b]);
    }
  }
  return result;
}
function projections(at) {
  return directions().map(([a,b],i) => {
    const x = a*a, y = a*b, z = b*b, s = x+z;
    const matrix = 'matrix('+x+','+y+';'+y+','+z+')';
    const formula = '$P='+(s===1?'':'frac(1,'+s+')')+matrix+'$';
    const u = '$u=('+a+','+b+')$';
    const v = '$v=('+(b?-b:0)+','+a+')$';
    const proofs = [
      'Use the direction '+u+'. My projection is '+formula+'.\n\nMultiplication gives $Pu=u$ and $Pv=0$ for '+v+'. These two vectors form an orthogonal basis.',
      'Take the line spanned by '+u+'. We have $u^T u='+s+'$. From $P=frac(uu^T,u^T u)$ we get '+formula+'. This fixes the line and kills its perpendicular.',
      'Here is a symmetric matrix for '+u+'.\n\n'+formula+'\n\nIts trace is one and its determinant is zero. Its two eigenvalues are zero and one, and $Pu=u$. Symmetry makes their eigenspaces perpendicular.',
      'Start with the normal vector '+v+'. Subtract the projection onto that normal from the identity. Since $v^T v='+s+'$, this gives '+formula+'. Its image is the line along '+u+'.',
      'For '+u+' I use the unit vector $w=frac(u,sqrt('+s+'))$. The projection maps $x$ to $(w^T x)w$. Its matrix $ww^T$ is '+formula+'.',
      'Choose '+u+' as a basis for the line. For any input vector $x$, its closest point on that line has the form $tu$, with $t=frac(u^T x,'+s+')$. The residual is perpendicular to $u$. This gives '+formula+'.'
    ];
    return { id:'a2-'+(i+1), type:'answer', question:'q2', owner:'p'+i, words:proofs[i%proofs.length],
      score:1+((i*7+6)%21), at:at+(20+i*2)*minute };
  });
}
function build() {
  const posts = [];
  lessons.forEach(([tag,title,words,answer,note],i)=>{
    const n = i+1, id = 'q'+n, topic = topics[i%4], at = moment - i*415*minute;
    const q = { id, type:'question', owner:'p'+((i*11+8)%45), title, topic, tag, words,
      at, score:6+((i*13+9)%37), accepted:n===2?'a2-3':i%4===2?'':'a'+n };
    posts.push(q);
    if (n===2) posts.push(...projections(at));
    else posts.push({ id:'a'+n,type:'answer', question:id, words:answer,
      owner:'p'+(45+(i*13)%65), score:4+(i*17+8)%31, at:at+(28+i%13*9)*minute });
    posts.push({ id:'c'+n,type:'comment', question:id, parent:n===2?'q2':'a'+n, words:note,
      owner:'p'+((i+27)%45), at:at+(160+i%8)*minute });
  });
  posts.push({ id:'c41',type:'comment',question:'q1',parent:'q1',owner:'p15',
    at:moment+12*minute,words:'Do you mean the usual topology on the real line?' });
  posts.push({ id:'c42',type:'comment',question:'q1',parent:'q1',owner:'p8',
    at:moment+17*minute,words:'Yes, with the usual distance.' });
  return posts;
}
export const fixed = build();
export const tags = [...new Set(lessons.map(row=>row[0]))].sort();

