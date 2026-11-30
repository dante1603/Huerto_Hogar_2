import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,normalizePreferences,readPreferences,savePreferences,resolveTheme,applyPreferences,PREFERENCES_KEY} from './preferences.js'

test('preferences: invalid or missing data falls back safely',()=>{
  assert.deepEqual(normalizePreferences({theme:'invalid',textSize:999,reducedMotion:'true'}),defaults)
  assert.deepEqual(readPreferences({getItem(){throw Error('blocked')}}),defaults)
  assert.deepEqual(readPreferences({getItem(){return '{invalid'}}),defaults)
})
test('preferences: explicit theme, system and storage',()=>{
  const values=new Map()
  const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}
  const pref={theme:'system',textSize:150,reducedMotion:true}
  assert.equal(savePreferences(storage,pref),true)
  assert.ok(values.has(PREFERENCES_KEY))
  assert.deepEqual(readPreferences(storage),pref)
  assert.equal(resolveTheme('system',true),'dark')
  assert.equal(resolveTheme('system',false),'light')
  assert.equal(resolveTheme('light',true),'light')
  assert.equal(savePreferences({setItem(){throw Error('blocked')}},pref),false)
  const root={dataset:{},style:{}}
  applyPreferences(pref,root,true)
  assert.deepEqual(root,{dataset:{theme:'dark',motion:'reduce'},style:{fontSize:'150%'}})
})
