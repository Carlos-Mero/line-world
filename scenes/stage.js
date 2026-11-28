'use strict';

function createMVSequence(timeline) {
  const gardens=chorusPassages(timeline),verse=secondVerseRange(timeline),rap=rapRange(timeline);
  const bridge=bridgeRange(timeline),finale=finaleRange(timeline),outro=outroRange(timeline);
  const credits=createCreditsScore(timeline);
  return {credits,at(time,frameMode=false){
    if(time>=credits.start)return {scene:'credits',time};
    if(time>=outro.start)return {scene:'outro',time};
    if(time>=finale.start)return {scene:'finale',time};
    if(time>=bridge.start)return {scene:'bridge',time};
    const passage=gardens.find(p=>time>=p.start&&time<p.end);
    if(passage){
      // Preserve frame registration between the two repeated garden takes.
      const snapped=frameMode&&Math.abs(time*30-Math.round(time*30))<1e-7;
      return {scene:'garden',time:snapped?(Math.round(time*30)-Math.ceil(passage.start*30))/30:time-passage.start};
    }
    if(time>=rap.start)return {scene:'rap',time};
    if(time>=verse.start)return {scene:'verse2',time};
    return {scene:'opening',time};
  }};
}

function attachMVBackdrop(stage, timeline, frameMode) {
  const layer = stage.querySelector('.mv-backdrop');
  const canvas = layer.querySelector('canvas');
  const message = document.getElementById('graphics-status');
  const sequence=createMVSequence(timeline),titles=createEndTitles(stage,sequence.credits);
  let film, failure, lastTime = 0;

  function report(error) {
    failure = error;
    message.textContent = 'MV 画面需要 WebGL 2，请启用浏览器的图形加速后重新加载。';
    message.hidden = false;
    layer.dataset.renderer = 'unavailable';
  }

  function draw(time) {
    lastTime = time;
    const take=sequence.at(time,frameMode),name=take.scene;
    for(const mode of ['garden','rap','bridge','finale','outro','credits'])
      layer.toggleAttribute('data-'+mode,name===mode);
    if(name!=='credits')titles.hide();
    if (!failure) {
      try {
        film ??= createMVFilm(canvas, timeline, sequence);
        const {fade,source}=film.draw(take,stage.clientWidth,stage.clientHeight);
        if(name==='credits')titles.draw(time,source);
        if(fade===undefined)stage.style.removeProperty('--scene-caption-opacity');
        else stage.style.setProperty('--scene-caption-opacity',String(fade));
        layer.dataset.renderer = 'three';
      } catch (error) {
        console.error(error);
        report(error);
      }
    }
    if (failure) {
      message.hidden = false;
      if (frameMode) throw failure;
    }
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    report(new Error('WebGL 图形上下文已丢失'));
  });
  canvas.addEventListener('webglcontextrestored', () => {
    film?.dispose();
    film = failure = null;
    message.hidden = true;
    draw(lastTime);
  });
  if (!frameMode) new ResizeObserver(() => draw(lastTime)).observe(stage);
  return {draw, get device() { return film?.device; }};
}
