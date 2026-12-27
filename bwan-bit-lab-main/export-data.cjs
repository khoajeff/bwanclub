// Writes the scientific data and the engine's substance/reaction catalogue as JSON (bwan-static/data/).
// The browser loads the .js module so the site also works from file://; science-tests.cjs checks the JSON stays in sync.
const fs=require('node:fs'),path=require('node:path');
const D=require('./bwan-static/science-data.js'),E=require('./bwan-static/engine.js');
const catalogue={species:E.species,stocks:E.catalogue,precipitates:E.precipitates,reactions:E.reactionBook.map(({id,title,equation,conditions,observation,sourceUrls})=>({id,title,equation,conditions,observation,sourceUrls}))};
if(require.main===module){const out=path.join(__dirname,'bwan-static','data');fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'science-data.json'),JSON.stringify(D,null,1)+'\n');
 fs.writeFileSync(path.join(out,'substances-reactions.json'),JSON.stringify(catalogue,null,1)+'\n');
 console.log('Wrote bwan-static/data/science-data.json and substances-reactions.json');}
module.exports={D,catalogue};
