window.icon = (function(){
const glyphs={
 down:'m6 9 6 6 6-6',right:'m9 6 6 6-6 6',back:'M20 12H4m7-7-7 7 7 7',
 upRight:'M5 19 19 5M6 5h13v13',
 copy:'M9 8h11v13H9z M15 5V3H4v13h2',
 save:'M6 3h12v18l-6-4-6 4z',plus:'M12 5v14M5 12h14',close:'m6 6 12 12M6 18 18 6',
 check:'m4 12 5 5L20 6',expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 reset:'M4 4v6h6M4 10a8.3 8.3 0 1 1 1.5 7',
 orbit:'M12 4c4 0 4 16 0 16S8 4 12 4zM4 10c-6 6 17 8 18 2 0-1-1-2-3-3m-14-2-1 4 4-1',
 cube:'m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10',
 compare:'M4 6h16M4 12h10M4 18h16M8 3v18',stats:'M4 19v-5m5 5V9m5 10V5m5 14V8',
 info:'M12 3a9 9 0 1 0 .01 0M12 11v5m0-9v.5',import:'M5 8H3v12h18V8h-2M12 2v13m-5-5 5 5 5-5',
 search:'M10 3a7 7 0 1 0 .01 0M15 15l6 6',trash:'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15m-9 4v7m4-7v7',
 swap:'M3 7h17l-4-4M21 17H4l4 4',edit:'M3 21l5-1L21 7l-4-4L4 16zm11-15 4 4',
 layers:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3',
 target:'M12 4a8 8 0 1 0 .01 0M12 2v5m0 10v5M2 12h5m10 0h5',
}
const parts={
 apex:'M3 26 16 5l13 21H3zm7-4 6-10 6 10h-6l-2 4',
 muzzle:'M3 13h5v-3h19l2 2v8l-2 2H8v-3H3zM11 10v12m5-9-2 6m7-6-2 6m7-6-2 6',
 barrel:'M2 14h5v-2h10v2h11v4H17v2H7v-2H2zM10 12v8m4-8v8m12-6v4',
 stock:'M3 8h12l5 4h9v5h-9L5 25H3zM7 8v16m4-9v4l6-4z',
 'rear-grip':'M8 6h17v4l-3 1-5 13 1 2H8l-1-2 5-14H8zM11 15l8 3m-9 0 8 3m-9 0 8 3',
 underbarrel:'M4 6h24v4H4zm5 4 3 3-3 12 9 1 2-13 3-3m-11 6 7 1m-8 2 7 1m-8 2 7 1',
 bolt:'M2 12h4v-2h20v7H6v-2H2zM9 10v7m4-7v7m8 0 3 6h4v-3l-3-3',
 optic:'M2 11h6l3 2h8l6-4h4v12h-4l-6-4h-8l-3 2H2zM6 11v8m7-6V9h5v4m-5 4v5m4-5v5m-7 0h10',
 magazine:'M7 6h14q-1 10 6 18l-12 5Q8 21 7 6zM7 10h14m-9 3 4 11m0-11 4 10',
 laser:'M3 11h18v10H3zM6 11V8h11v3m4 3h4v4h-4m-10-2h4m12 0h3',
 ammunition:'M4 25V11l3-6 3 6v14H4zm9 0V11l3-6 3 6v14h-6zm9 0V11l3-6 3 6v14h-6zM4 21h6m3 0h6m3 0h6',
 comb:'M2 19V9h17l10 8v4L17 16zM7 12h10',
 'trigger-action':'M6 7h20M10 7v11q0 7 13 7M18 7q-6 10 2 13',
 guard:'M3 10h26v6l-5 5H8l-5-5zM9 10v7m5-7v7m5-7v7m5-7v7',
 cylinder:'M5 10l5-3h13l4 4v11l-4 3H9l-4-4zM9 8v16m13-16v16M12 13h7m-7 6h7'
}
return (name,size=18)=>{
 const part=Object.hasOwn(parts,name), view=part?32:24
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 '+view+' '+view+'" fill="none" stroke="currentColor" stroke-width="'+(part?1.55:1.75)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+(part?parts[name]:glyphs[name]||glyphs.layers)+'"/></svg>'
}
})()
