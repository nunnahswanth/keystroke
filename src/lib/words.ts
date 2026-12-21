// A list of common English words for tests. Kept short and plain on purpose.
export const WORDS = `the be to of and a in that have it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is was are been has had were said did made find long down side been call world may part great where help through much before line right too mean old same tell boy follow came show also around form three small set put end does another well large must big even such turn here why ask went men read need land different home move try kind hand picture again change off play spell air away animal house point page letter mother answer found study still learn should america light thought head under story saw left few while along might close something seem next hard open example begin life always those both paper together got group often run important until children side feet car mile night walk white sea began grow took river four carry state once book hear stop without second later miss idea enough eat face watch far real almost let above girl sometimes mountain cut young talk soon list song being leave family body music color stand sun question fish area mark dog horse birds problem complete room knew since ever piece told usually friends easy heard order red door sure become top ship across today during short better best however low hours black products happened whole measure remember early waves reached listen wind rock space covered fast several hold himself toward five step morning passed vowel true hundred against pattern numeral table north slowly money map farm pulled draw voice seen cold cried plan notice south sing war ground fall king town unit figure certain field travel wood fire upon`.split(/\s+/);

export function randomWords(count: number, seed = Math.random()): string[] {
  // Small seeded generator so a test is reproducible within a session.
  let s = Math.floor(seed * 2 ** 31) || 1;
  const rand = () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    let w = WORDS[Math.floor(rand() * WORDS.length)];
    if (out.length && w === out[out.length - 1]) w = WORDS[(WORDS.indexOf(w) + 7) % WORDS.length];
    out.push(w);
  }
  return out;
}
