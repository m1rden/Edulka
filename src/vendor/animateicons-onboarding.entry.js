import { createIcon } from '@animateicons/vanilla';
import {
  ChevronLeft,
  ChevronRight,
  Calendar01,
  BookOpen01,
} from '@animateicons/vanilla/huge';
import { Repeat, ShoppingBasket, MessageSquareShare, ListOrdered, Check, Cloud, Eye, EyeOff } from '@animateicons/vanilla/lucide';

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

const guidePassToggle=document.querySelector('[data-a="guideToggleClientPass"]');
const guidePassIconTarget=guidePassToggle?.querySelector('[data-guide-password-eye]');
function setGuidePasswordIcon(isVisible,animate=false){
  if(!guidePassIconTarget)return;
  const icon=createIcon(isVisible?Eye:EyeOff,{size:19,duration:.55,color:'currentColor'});
  guidePassIconTarget.replaceChildren(icon);
  if(animate)playIcon(icon);
}
setGuidePasswordIcon(false);
document.addEventListener('click',e=>{
  if(!e.target.closest('[data-a="guideToggleClientPass"]'))return;
  const input=document.querySelector('[data-guide-field="clientPass"]');
  if(input)setGuidePasswordIcon(input.type!=='password',true);
});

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
  const icon=createIcon(ChevronLeft,{size:21,duration:1,color:'currentColor'});
  const target=backButton.querySelector('.intro-back-icon');
  target?.replaceChildren(icon);
  backButton.addEventListener('pointerenter',()=>playIcon(icon));
  backButton.addEventListener('pointerleave',()=>icon.stopAnimation());
  backButton.addEventListener('focus',()=>playIcon(icon));
  backButton.addEventListener('blur',()=>icon.stopAnimation());
}

const storageCloudTarget=document.querySelector('[data-animate-guide-cloud]');
const storageCloudIcon=mountAnimatedIcon(storageCloudTarget,Cloud,{size:47,duration:1,color:'#ffffff'});
window.playGuideStorageCloud=()=>playIcon(storageCloudIcon);

const soloDoneCheckIcons=new WeakMap();
document.querySelectorAll('[data-guide-solo-check]').forEach(target=>{
  const icon=mountAnimatedIcon(target,Check,{size:53,duration:1,color:'#ffffff'});
  const page=target.closest('[data-intro-page]');if(icon&&page)soloDoneCheckIcons.set(page,icon);
});
window.playSoloDoneCheck=page=>{const icon=page&&soloDoneCheckIcons.get(page);if(!motionQuery.matches)icon?.startAnimation()};
window.stopSoloDoneCheck=page=>{const icon=page&&soloDoneCheckIcons.get(page);icon?.stopAnimation()};

function mountRepeatIcons(){
  document.querySelectorAll('.intro-replay-icon').forEach(target=>{
    if(target.dataset.mounted)return;
    const button=target.closest('[data-a="introReplay"]');
    if(!button)return;
    target.dataset.mounted='true';
    const icon=createIcon(Repeat,{size:24,duration:1,color:'#ffffff'});
    target.replaceChildren(icon);
    button.addEventListener('pointerenter',()=>playIcon(icon));
    button.addEventListener('pointerleave',()=>icon.stopAnimation());
    button.addEventListener('focus',()=>playIcon(icon));
    button.addEventListener('blur',()=>icon.stopAnimation());
  });
}
mountRepeatIcons();
new MutationObserver(mountRepeatIcons).observe(document.body,{childList:true,subtree:true});

const icons=[];
for(const [selector,shape] of [
  ['[data-intro-icon="basket"]',ShoppingBasket],
  ['[data-intro-icon="send"]',MessageSquareShare],
  ['[data-intro-icon="steps"]',ListOrdered],
  ['[data-intro-icon="calendar"]',Calendar01],
  ['[data-intro-icon="book"]',BookOpen01],
]){
  const target=document.querySelector(selector);
  if(target){
    const largeStepIcon=['basket','send','steps'].some(name=>selector.includes(`intro-icon="${name}"`));
    const icon=mountAnimatedIcon(target,shape,{size:largeStepIcon?20:16,duration:1,color:largeStepIcon?'#ffffff':'currentColor'});
    if(icon)icons.push(icon);
  }
}
let guideTimers=[];
window.playIntroGuideIcons=()=>{
  guideTimers.forEach(clearTimeout);guideTimers=[];
  if(motionQuery.matches)return;
  icons.forEach((icon,index)=>guideTimers.push(setTimeout(()=>playIcon(icon),index*120)));
};
