// Images with no verified redistribution permission stay on the publisher's server.
export const external=new Set([
 'images/5cars.png','images/authors/mine.png','images/authors/jo.png','images/IMS2_front_cover.png',
 'images/redundant-adjectives-blue-triangle.png','images/pie-3d.jpg',
 'prob/Coin.png','games/BluePlatonicDice.png','dist/Polar.png','games/Knucklebone.png',
 'art/DicePlayers.png','art/Fortuna.png','games/CrapsTable.svg','games/RouletteBoard.svg',
 'apps/Car.svg','apps/Goat.svg','games/ContinentalCongressLottery.png'
]);
export const credits={
 'dist/Spherical.png':'Dmcq · CC BY-SA 3.0 · https://creativecommons.org/licenses/by-sa/3.0/',
 'martingales/Martingale.png':'Danielle M. · CC BY 3.0 · https://creativecommons.org/licenses/by/3.0/',
 'images/rissosDolphin.jpg':'Mike Baird · CC BY 2.0 · https://creativecommons.org/licenses/by/2.0/',
 'images/brushtail-possum/brushtail-possum.jpg':'Greg Schecter · CC BY 2.0 · https://creativecommons.org/licenses/by/2.0/'
};
// Repairs are recorded alongside the text. Restrict replacements to the affected page.
export const corrections={
 'dist/Joint.html':[['\\(f given by','\\(f\\) given by']],
 'dist/Discrete.html':[['1\\)\\) by assumption','1\\) by assumption']],
 'dist/Conditional.html':[['5\\}). A bulb','5\\}\\). A bulb']],
 'dist/Transformations.html':[['\\inty)','\\infty)']],
 'dist/Convergence.html':[['\\infty), this is the distribution','\\infty)\\), this is the distribution']],
 'expect/Generating.html':[['\\R) with probability','\\R\\) with probability'],['\\infty) with probability','\\infty)\\) with probability'],['for \\(t \\in \\R).','for \\(t \\in \\R\\).']],
 'sample/Mean.html':[['x \\in A_j \\','x \\in A_j \\]']],
 'sample/Variance.html':[['-2/875\\)\\)','-2/875\\)']],
 'special/Wald.html':[['{2 \\mu^2 x}\\right], \\quad x \\in (0, \\infty)','{2 \\mu^2 x}\\right], \\quad x \\in (0, \\infty)\\]']],
 'point/Moments.html':[['\\W_n^2','W_n^2']],
 'games/PokerDice.html':[['1896 / 7776 \\approx 0.24383 ','1896 / 7776 \\approx 0.24383 \\)']],
 'poisson/Exponential.html':[['n p_n \\to r \\in (0, \\infty\\) \\)','n p_n \\to r \\in (0, \\infty) \\)']],
 'bernoulli/Walk.html':[['X_{2 j} \\gt 0\\) =','X_{2 j} \\gt 0) =']],
 'urn/MultiHypergeometric.html':[['x + y + z = 10\\)\\]','x + y + z = 10\\]']],
 'brown/Standard.html':[['\\5\\{','\\max\\{'],['\\lef[','\\left['],['and is independent of \\( \\mathscr{F}\n','and is independent of \\( \\mathscr{F}\\) [source ends here]\n']]
};
export const redirects={
 'foundations/Metric.html#rnn':'foundations/Metric.html#nrm2',
 'foundations/Functions.html#sct':'foundations/Functions.html#prd',
 'foundations/Measurable.html#diag':'foundations/Measurable.html#prd10',
 'foundations/Measure.html#prd':'foundations/Measurable.html#prd',
 'foundations/Measure.html#jor':'foundations/General.html#jor',
 'foundations/Measure.html#hah':'foundations/General.html#hah',
 'foundations/Probability.html':'prob/Probability.html',
 'prob/Probability.html#dfif':'prob/Probability.html#dif',
 'prob/Probability.html#dem':'foundations/Sets.html#dem',
 'prob/Conditional.html#pst':'prob/Conditional.html#dia4',
 'prob/Conditional.html#pol':'prob/Conditional.html#urn3',
 'prob/Measure.html#cov':'foundations/Measure.html#cov',
 'prob/Probability2.html#tai1':'prob/Probability2.html#tail1',
 'Markov/index.html':'markov/index.html',
 'foundations/Structures.html#prm':'foundations/Structures.html#per',
 'foundations/Structures.html#cmb':'foundations/Structures.html#com',
 'dist/distribution%20function.html':'dist/CDF.html',
 'dist/distribution%20function.html#qnt':'dist/CDF.html#qnt',
 'prob/Evets.html':'prob/Events.html',
 'Brown/index.html':'brown/index.html',
 'special/mom':'special/Triangle.html#mom',
 'dist/continuous.html':'dist/Continuous.html',
 'processes/index.html':'prob/Processes.html',
 'dist/discrete.html':'special/UniformDiscrete.html',
 'interval/two2':'interval/Bernoulli.html#two2',
 'bernoulli/hyp4':'bernoulli/Binomial.html#hyp4',
 'dist/Joint.html#fac':'dist/Joint.html#ind2',
 'urn/MultiHypergeometric.html#moom2':'urn/MultiHypergeometric.html#mom2',
 'Markov/BirthDeath.html':'markov/BirthDeath.html',
 'Markov/WalkGraph.html':'markov/WalkGraph.html',
 'games/Timid.html#win3':'games/Timid.html#win2',
 'games/timid.html':'games/Timid.html',
 'foundations/Mea%60':'foundations/Measure.html',
 'poisson/est1':'poisson/Splitting.html#est1',
 'Poisson/Gamma.html':'poisson/Gamma.html',
 'renewal/Introduction.html#cmp':'renewal/Introduction.html#cmp1',
 'foundations/Metric.html#hol':'foundations/Metric.html#hol1',
 'markov/trn5':'markov/Discrete.html#trn5',
 'markov/limiting.html':'markov/Limiting.html',
 'martingales/mct1':'martingales/Convergence.html#mct1'
};
