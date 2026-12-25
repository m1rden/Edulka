import { createIcon } from '@animateicons/vanilla';
import { ChevronRight } from '@animateicons/vanilla/huge';

const button=document.querySelector('.intro-start');
const target=button?.querySelector('.intro-start-icon');
if(button&&target){
  const icon=createIcon(ChevronRight,{size:21,duration:1,color:getComputedStyle(button).color});
  target.replaceChildren(icon);
  button.addEventListener('pointerenter',()=>icon.startAnimation());
  button.addEventListener('pointerleave',()=>icon.stopAnimation());
}
