module.exports=name=>{
 const target={exports:{}}
 new Function('module',require('node:fs').readFileSync(__dirname+'/../public/civic/'+name+'.js','utf8'))(target)
 return target.exports
}
