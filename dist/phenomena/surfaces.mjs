const surfaces = {
  earth:'earth_daymap', sun:'sun', mercury:'mercury', venus:'venus-clouds',
  mars:'mars', jupiter:'jupiter', saturn:'saturn', uranus:'uranus', neptune:'neptune',
  rings:'saturn_ring_alpha',
};

export function createSurfaceLibrary(T, onLoad) {
  const textures=new Map();
  const loader=new T.TextureLoader();
  let alive=true;
  return {
    get(key) {
      const file=surfaces[key];
      if(!file&&key!=='moon') return null;
      if(!textures.has(key)){
        textures.set(key,null);
        const url=new URL(file ? `./assets/surfaces/${file}.webp` : '../moon-lroc-2k.webp',import.meta.url);
        loader.load(url.href, texture=>{
          if(!alive){texture.dispose();return;}
          texture.colorSpace=T.SRGBColorSpace;
          textures.set(key,texture);
          onLoad?.(key,texture);
        },undefined,()=>{});
      }
      return textures.get(key);
    },
    dispose() {
      alive=false;
      for(const texture of textures.values())texture?.dispose();
      textures.clear();
    },
  };
}
