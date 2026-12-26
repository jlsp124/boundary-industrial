/**
 * The same MP4 serves both this path and the native video fallback.
 * tools/film.py records exact packet boundaries. Each group starts with an IDR
 * and has no B-frames, so we can seek in either direction with a bounded cache.
 */
interface Track {
  codec:string
  width:number
  height:number
  description:number[]
  offsets:number[]
  keys:number[]
}
const tracks = import.meta.glob<Track>('../assets/film/rise-*.json',{eager:true,import:'default'})
const rate = 24
const maxFrames = 9

export function openReel(shot:string, url:string, canvas:HTMLCanvasElement,
  redraw:()=>void, fallback:(reason:'codec'|'network')=>void) {
  const index = tracks['../assets/film/rise-'+shot+'.json']
  if (!index || !window.VideoDecoder?.isConfigSupported || !window.EncodedVideoChunk) return null
  const ctx = canvas.getContext('2d',{alpha:false})
  if (!ctx) return null
  const {width,height,keys,offsets} = index
  const length = offsets.length-1
  const config:VideoDecoderConfig = {
    codec:index.codec, codedWidth:width, codedHeight:height,
    description:new Uint8Array(index.description), optimizeForLatency:true,
  }
  const stop = new AbortController()
  const bytes = new Uint8Array(offsets[length])
  const cache = new Map<number,VideoFrame>()
  let decoder: VideoDecoder | undefined
  let received = 0, wanted = -1, shown = -1
  let decoding = false, closed = false, idle = 0, watchdog = 0

  function release() {
    clearTimeout(watchdog)
    clearTimeout(idle)
    if (decoder && decoder.state!=='closed') decoder.close()
    decoder = undefined
    for (const f of cache.values()) f.close()
    cache.clear()
  }

  function dispose() {
    closed = true
    stop.abort()
    release()
    canvas.width = canvas.height = 1
    delete canvas.dataset.frame
  }

  function fail(reason:'codec'|'network') {
    if (closed) return
    dispose()
    fallback(reason)
  }

  function remember(frame:VideoFrame) {
    if (closed) { frame.close(); return }
    const n = Math.round(frame.timestamp*rate/1e6)
    cache.get(n)?.close()
    cache.set(n,frame)
    if (cache.size>maxFrames) {
      let remove = n
      for (const k of cache.keys()) {
        if (Math.abs(k-wanted)>Math.abs(remove-wanted)) remove=k
      }
      cache.get(remove)!.close()
      cache.delete(remove)
    }
    redraw()
  }

  async function decode() {
    if (closed || decoding || wanted<0 || wanted===shown || cache.has(wanted)) return
    let group = keys.length-1
    while (group>0 && keys[group]>wanted) group--
    const start = keys[group], end = keys[group+1] ?? length
    if (received<offsets[end]) return
    decoding = true
    clearTimeout(idle)
    // Some implementations can lose a hardware decoder mid-session.
    watchdog = window.setTimeout(()=>fail('codec'),2700)
    try {
      if (!decoder) {
        decoder = new VideoDecoder({output:remember,error:()=>fail('codec')})
        decoder.configure(config)
      }
      for (let i=start;i<end;i++) {
        decoder.decode(new EncodedVideoChunk({
          type:i===start ? 'key' : 'delta',
          timestamp:Math.round(i*1e6/rate),
          data:bytes.subarray(offsets[i],offsets[i+1]),
        }))
      }
      await decoder.flush()
      if (closed) return
      clearTimeout(watchdog)
      decoding = false
      // Keep the last drawing, release all decoded surfaces when the scroll stops.
      idle = window.setTimeout(release,1600)
      redraw()
    } catch { fail('codec') }
  }

  async function load() {
    try {
      const capability = await VideoDecoder.isConfigSupported(config)
      if (closed) return
      if (!capability.supported) return fail('codec')
    } catch { return fail('codec') }
    try {
      const response = await fetch(url,{signal:stop.signal})
      if (!response.ok || !response.body) return fail('network')
      const reader = response.body.getReader()
      while (!closed) {
        const part = await reader.read()
        if (part.done) break
        bytes.set(part.value,received)
        received += part.value.length
        void decode()
      }
      if (received!==bytes.length) fail('network')
    } catch { fail('network') }
  }
  // Let the caller store the handle before any capability check can fail.
  void Promise.resolve().then(load)

  return {
    sample(frame:number) {
      wanted = frame
      if (closed || wanted===shown) return shown
      void decode()
      // Present the closest available frame in the current direction of travel.
      // Late output from a previous scroll direction cannot pull the view back.
      let next = shown
      for (const i of cache.keys()) {
        if (wanted>shown ? i<=wanted && i>next : i>=wanted && i<next) next=i
      }
      if (next!==shown && Math.abs(next-wanted)<=8) {
        if (canvas.width!==width || canvas.height!==height) {
          canvas.width = width
          canvas.height = height
        }
        ctx!.drawImage(cache.get(next)!,0,0)
        shown = next
        canvas.dataset.frame = String(shown)
      }
      return shown
    },
    dispose,
  }
}
