import { delay } from '../../../utils.js';

const MenuAudio = {
    audio: null,
    unlocked: false,
    targetVolume: 1.0,
    fadeTimer: null,

    init(src) {
        if (this.audio) return;

        this.audio = document.createElement('audio');
        this.audio.src = src;
        this.audio.loop = true;
        this.audio.volume = 0;
        this.audio.preload = 'auto';

        document.body.appendChild(this.audio);
    },


    unlock() {
        if (this.unlocked || !this.audio) return;
        this.unlocked = true;
    },


    fadeTo(volume, duration = 600, onEnd) {
        if (!this.audio) return;

        clearInterval(this.fadeTimer);

        const start = this.audio.volume;
        const delta = volume - start;
        const steps = 30;
        const stepTime = duration / steps;
        let i = 0;

        this.fadeTimer = setInterval(() => {
            i++;
            this.audio.volume = start + delta * (i / steps);

            if (i >= steps) {
                this.audio.volume = volume;
                clearInterval(this.fadeTimer);
                this.fadeTimer = null;
                onEnd?.();
            }
        }, stepTime);
    },


    enterMenu() {
        if (!this.audio) return;

        this.audio.volume = 0.001;
        this.audio.play();          
        this.fadeTo(this.targetVolume);
    },

        leaveMenu() {
        if (!this.audio) return;

        this.fadeTo(0, 600, () => {
            this.audio.pause();
        });
    }

};

window.MenuAudio = MenuAudio;


(function() {
    'use strict';
    const wait = async(millis)=>(new Promise(resolve=>setTimeout(resolve,millis)));
    const debounce = (func, delay = 100)=>{
        let to;
        return (...args) => {
            if (to) clearTimeout(to);
            to = setTimeout(()=>func.apply(this, args), delay);
        };
    };

    document.addEventListener(
        'pointerdown',
        () => {
            MenuAudio.unlock();
            MenuAudio.enterMenu();
        },
        { once: true }
    );



    MenuAudio.init('/backgrounds/menu_theme.mp3');

    const navPanel = document.querySelector('#right-nav-panel');

    if (navPanel) {
        const handleMenuType = (type) => {
            if (type === 'characters') {
                // Menú
                MenuAudio.enterMenu();
            } else if (type === 'character_edit') {
                // Chat
                MenuAudio.leaveMenu();
            }
        };

        // Estado inicial (importante)
        handleMenuType(navPanel.dataset.menuType);

        const moMenu = new MutationObserver((mutations) => {
            for (const m of mutations) {
                if (m.type === 'attributes' && m.attributeName === 'data-menu-type') {
                    handleMenuType(navPanel.dataset.menuType);
                }
            }
        });

        moMenu.observe(navPanel, {
            attributes: true,
            attributeFilter: ['data-menu-type'],
        });
    }


    let videoEl;

    /**@type {HTMLElement[]}*/([...document.querySelectorAll('#bg1')]).forEach(it=>it.style.backgroundPosition = 'center');

    const replaceBg = async(muts = [])=>{
        console.log('[STVBG]', 'replaceBg', muts);
        await wait(1000);
        const el = document.querySelector('#bg1');
        const bg = window.getComputedStyle(el).background;
        const bgUrl = bg.replace(/^.*?url\(['"]?([^'")]+)['"]\).*?$/, '$1');
        let url;
        if (bgUrl && bgUrl != bg) {
            url = bgUrl;
        }
        console.log('[STVBG]', url);
        if (url.match(/^.+\.[a-z0-z]+\.[a-z0-9]+$/i)) {
            const vurl = url.replace(/^(.+\.[a-z0-z]+)\.[a-z0-9]+$/i, '$1');
            console.log('[STVBG]', vurl);
            const resp = await fetch(vurl, {
                method: 'HEAD',
            });
            console.log('[STVBG]', resp);
            if (resp.ok) {
                const v = document.createElement('video'); {
                    v.loop = true;
                    v.autoplay = true;
                    v.muted = true;
                    v.style.position = 'absolute';
                    v.style.height = '100%';
                    v.style.width = '100%';
                    v.style.objectFit = 'cover';
                    v.style.opacity = '0';
                    v.style.transition = '400ms linear';
                    v.src = vurl;
                }
                el.append(v);
                await delay(20);
                v.style.opacity = '1';
                while (true) {
                    try {
                        await v.play();
                        break;
                    } catch(ex) {
                        await wait(100);
                    }
                }
                await delay(450);
                videoEl?.remove();
                videoEl = v;

            }
        } else if (videoEl) {
            videoEl.remove();
        }
    };
    replaceBg();

    const mo = new MutationObserver(debounce(replaceBg));
    mo.observe(document.querySelector('#bg1'), { attributes:true });

    const replaceThumbs = async(muts = [])=>{
        rtp = new Promise(async(resolve)=>{
            for (const bg of /**@type {HTMLElement[]}*/([...document.querySelectorAll('#bg_menu_content .bg_example[bgfile]:not(.stvbg)')])) {
                bg.classList.add('stvbg');
                const url = bg.getAttribute('bgfile');
                if (url.match(/^.+\.[a-z0-z]+\.[a-z0-9]+$/i)) {
                    const vurl = `/backgrounds/${url.replace(/^(.+\.[a-z0-z]+)\.[a-z0-9]+$/i, '$1')}`;
                    console.log('[STVBG]', vurl);
                    const resp = await fetch(vurl, {
                        method: 'HEAD',
                    });
                    console.log('[STVBG]', resp);
                    if (resp.ok) {
                        const v = document.createElement('video'); {
                            v.loop = true;
                            // v.autoplay = true;
                            v.muted = true;
                            v.style.position = 'absolute';
                            v.style.height = '100%';
                            v.style.width = '100%';
                            v.style.objectFit = 'cover';
                            v.style.zIndex = '0';
                            v.src = vurl;
                        }
                        /**@type {HTMLElement}*/(bg.querySelector('.BGSampleTitle')).style.zIndex = '1';
                        bg.style.background = 'none';
                        bg.addEventListener('pointerover', ()=>v.play());
                        bg.addEventListener('pointerout', ()=>v.pause());
                        bg.append(v);
                    }
                }
            }
            resolve();
        });
    };
    let rtq = 0;
    let rtp = Promise.resolve();
    replaceThumbs();
    const queueReplaceThumbs = async()=>{
        rtq++;
        await rtp;
        if (--rtq == 0) replaceThumbs();
    };
    const moThumbs = new MutationObserver(debounce(queueReplaceThumbs));
    moThumbs.observe(document.querySelector('#bg_menu_content'), { childList:true, subtree:true });
})();

$(document).ready(function () {
    const addSettings = () => {
        const html = `
		<div class="vbg--settings">
			<div class="inline-drawer">
				<div class="inline-drawer-toggle inline-drawer-header">
					<b>Video Backgrounds</b>
					<div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
				</div>
				<div class="inline-drawer-content" style="font-size:small;">
					<h2>How To Use</h2>
					<ol style="padding-left: 1.5em;">
						<li>
							Use your file explorer to place the video file you want to use into SillyTavern's backgrounds folder:
							<pre>.../SillyTavern/public/backgrounds/</pre>
						</li>
						<li>
							Place any image file with the exact same name (including the video's filename extension) plus the image files extension into the backgrounds folder.<br>
							Example:<br>
							video file: <code>MyVideo.mp4</code><br>
							image file: <code>MyVideo.mp4.jpg</code><br>&nbsp;
						</li>
						<li>
							Start / reload SillyTavern and select the image file as your background.
						</li>
					</ol>
				</div>
			</div>
		</div>
		`;
        $('#extensions_settings').append(html);
    };
    addSettings();
});
