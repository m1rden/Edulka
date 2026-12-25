import { createIcon } from '@animateicons/vanilla';
import {
  ChevronLeft,
  ChevronRight,
  ShoppingBasket01,
  Send,
  Timer01,
  Calendar01,
  BookOpen01,
} from '@animateicons/vanilla/huge';

const motionQuery=matchMedia('(prefers-reduced-motion: reduce)');
const playIcon=icon=>{if(!motionQuery.matches)icon?.startAnimation()};
function mountAnimatedIcon(target,shape,options={}){
  if(!target)return null;
  const icon=createIcon(shape,options);
  target.replaceChildren(icon);
  const start=()=>playIcon(icon);
  const stop=()=>icon.stopAnimation();
  target.addEventListener('pointerenter',start);
  target.addEventListener('pointerleave',stop);
  target.addEventListener('focus',start);
  target.addEventListener('blur',stop);
  return icon;
}

const nextButton=document.querySelector('.intro-start');
const nextTarget=nextButton?.querySelector('.intro-start-icon');
if(nextButton&&nextTarget){
  const icon=mountAnimatedIcon(nextTarget,ChevronRight,{size:21,duration:1,color:getComputedStyle(nextButton).color});
  nextButton.addEventListener('pointerenter',()=>playIcon(icon));
  nextButton.addEventListener('pointerleave',()=>icon?.stopAnimation());
  nextButton.addEventListener('focus',()=>playIcon(icon));
  nextButton.addEventListener('blur',()=>icon?.stopAnimation());
}

const backButton=document.querySelector('.intro-back');
if(backButton){
  const icon=createIcon(ChevronLeft,{size:46,duration:1,color:'#ffffff'});
  const target=backButton.querySelector('.intro-back-icon');
  target?.replaceChildren(icon);
  backButton.addEventListener('pointerenter',()=>playIcon(icon));
  backButton.addEventListener('pointerleave',()=>icon.stopAnimation());
  backButton.addEventListener('focus',()=>playIcon(icon));
  backButton.addEventListener('blur',()=>icon.stopAnimation());
}

const icons=[];
for(const [selector,shape] of [
  ['[data-intro-icon="basket"]',ShoppingBasket01],
  ['[data-intro-icon="send"]',Send],
  ['[data-intro-icon="timer"]',Timer01],
  ['[data-intro-icon="calendar"]',Calendar01],
  ['[data-intro-icon="book"]',BookOpen01],
]){
  const target=document.querySelector(selector);
  if(target){
    const icon=mountAnimatedIcon(target,shape,{size:selector.includes('intro-icon="basket')||selector.includes('intro-icon="send')||selector.includes('intro-icon="timer')?23:16,duration:1,color:getComputedStyle(target).color});
    if(icon)icons.push(icon);
  }
}
let guideTimers=[];
window.playIntroGuideIcons=()=>{
  guideTimers.forEach(clearTimeout);guideTimers=[];
  if(motionQuery.matches)return;
  icons.forEach((icon,index)=>guideTimers.push(setTimeout(()=>playIcon(icon),index*120)));
};
