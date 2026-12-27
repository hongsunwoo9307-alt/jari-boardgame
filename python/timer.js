let current, interval, end
for (const button of document.querySelectorAll('[data-sec]')) {
  const label=button.textContent
  button.onclick=()=>{
    clearInterval(interval)
    if(current) current.textContent=current.dataset.label
    if(current===button){current=null;return}
    current=button
    button.dataset.label=label
    end=Date.now()+Number(button.dataset.sec)*1000
    function tick(){
      const left=Math.ceil((end-Date.now())/1000)
      button.textContent=left>0?'■ '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'시간 종료 · 확인'
      if(left<=0) clearInterval(interval)
    }
    tick()
    interval=setInterval(tick,250)
  }
}
