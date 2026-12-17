import {cpSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
mkdirSync('dist',{recursive:true})
for(const file of ['css','js','commerce.svg','_redirects','legal'])cpSync(file,'dist/'+file,{recursive:true})
writeFileSync('dist/index.html',readFileSync('index.html','utf8').replace('css/base.css','css/build.css'))
