import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const folder = new URL('../src/assets/film/',import.meta.url)
for (const name of (await readdir(folder)).filter(x=>x.endsWith('.mp4'))) {
  test(name+' matches its indexed keyframes and drawing aperture',async()=>{
    const data = await readFile(new URL(name,folder))
    const index = JSON.parse(await readFile(new URL(name.replace(/\.mp4$/,'.json'),folder),'utf8'))
    assert.equal(createHash('sha256').update(data).digest('hex'),index.sha256)
    assert.equal(index.offsets.length,146)
    assert.equal(index.offsets.at(-1),data.length)
    assert.equal(index.keys[0],0)
    assert.deepEqual([index.width,index.height],name.includes('tall') ? [760,1596] : [1536,960])
    assert.equal(index.codec,'avc1.'+Buffer.from(index.description).subarray(1,4).toString('hex'))
    for (let i=0;i<145;i++) {
      assert.ok(index.offsets[i]<index.offsets[i+1])
      assert.ok(i-index.keys.findLast(k=>k<=i)<8)
      const end=index.offsets[i+1]
      const types=[]
      for (let p=index.offsets[i];p<end;) {
        const size=data.readUInt32BE(p)
        types.push(data[p+4]&31)
        p+=size+4
        assert.ok(size>0 && p<=end)
      }
      assert.equal(types.includes(5),index.keys.includes(i))
    }
  })
}
