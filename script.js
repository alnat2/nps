document.addEventListener('DOMContentLoaded', () => {
    // 1. Sticky Header
    const header = document.getElementById('header');
    if (header) {
        const stickySentinel = document.createElement('div');
        stickySentinel.className = 'sticky-sentinel';
        stickySentinel.setAttribute('aria-hidden', 'true');
        document.body.prepend(stickySentinel);

        const stickyObserver = new IntersectionObserver(
            ([entry]) => {
                // Only add is-sticky when sentinel scrolled above top edge (and ignore rare bottom exits)
                header.classList.toggle('is-sticky', !entry.isIntersecting && entry.boundingClientRect.top < 0);
            },
            { threshold: 0 }
        );
        stickyObserver.observe(stickySentinel);
    }

    // 2. Mobile Menu Toggle
    const hamburger = document.querySelector('.hamburger');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileLinks = mobileMenu ? mobileMenu.querySelectorAll('a') : [];
    const logoLink = document.querySelector('.top-nav .logo');
    const mainEl = document.querySelector('main');
    const footerEl = document.querySelector('footer');
    const desktopMenuMQ = window.matchMedia('(min-width: 768px)');

    if (hamburger && mobileMenu) {
        const setOutsideInert = (isInert) => {
            [mainEl, footerEl, logoLink].forEach((el) => {
                if (el) el.inert = isInert;
            });
        };

        const setMobileMenuState = (isOpen) => {
            const nextOpen = Boolean(isOpen) && !desktopMenuMQ.matches;
            mobileMenu.classList.toggle('open', nextOpen);
            mobileMenu.inert = !nextOpen;
            hamburger.classList.toggle('is-open', nextOpen);
            if (header) {
                header.classList.toggle('menu-open', nextOpen);
            }
            hamburger.setAttribute('aria-expanded', String(nextOpen));
            hamburger.setAttribute('aria-label', nextOpen ? 'Закрыть меню' : 'Открыть меню');
            document.body.style.overflow = nextOpen ? 'hidden' : '';
            setOutsideInert(nextOpen);
        };

        // Ensure closed menu starts non-interactive even if HTML attribute is missing
        if (!mobileMenu.classList.contains('open')) {
            mobileMenu.inert = true;
        }

        hamburger.addEventListener('click', () => {
            setMobileMenuState(!mobileMenu.classList.contains('open'));
        });

        // Close menu when a link is clicked
        mobileLinks.forEach((link) => {
            link.addEventListener('click', () => {
                setMobileMenuState(false);
            });
        });

        // Close menu on Escape and trap Tab focus within trigger + overlay links
        document.addEventListener('keydown', (e) => {
            if (!mobileMenu.classList.contains('open')) return;

            if (e.key === 'Escape') {
                setMobileMenuState(false);
                hamburger.focus();
                return;
            }

            if (e.key === 'Tab' && mobileLinks.length > 0) {
                const first = hamburger;
                const last = mobileLinks[mobileLinks.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        });

        // Close menu and unlock scroll when resizing to tablet/desktop
        desktopMenuMQ.addEventListener('change', (e) => {
            if (e.matches && mobileMenu.classList.contains('open')) {
                setMobileMenuState(false);
            }
        });
    }

    // 3. Scroll Spy for Navigation Links
    const sections = document.querySelectorAll('main > section');
    const navLinks = document.querySelectorAll('.desktop-only .nav-item');

    if (sections.length > 0 && navLinks.length > 0) {
        const observerOptions = {
            root: null,
            rootMargin: '-50% 0px -50% 0px', // Trigger when section is exactly in the middle of the screen
            threshold: 0
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    const id = entry.target.getAttribute('id');

                    // Remove active from all links (also clears state when back on hero)
                    navLinks.forEach((link) => link.classList.remove('active'));
                    if (!id) return;

                    // Add active to current section's link
                    const activeLink = document.querySelector(`.desktop-only .nav-item[href="#${id}"]`);
                    if (activeLink) {
                        activeLink.classList.add('active');
                    }
                }
            });
        }, observerOptions);

        sections.forEach((section) => {
            observer.observe(section);
        });
    }

    // 4. Hero video breakpoint poster sync & reduced-motion handling
    const heroVideos = document.querySelectorAll('.case-bg-video');
    if (heroVideos.length > 0) {
        const mobileVideoMQ = window.matchMedia('(max-width: 767px)');
        const reducedMotionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
        const videosNeedingReload = new WeakSet();

        const syncHeroVideo = (shouldReload = false) => {
            heroVideos.forEach((video) => {
                const targetPoster = mobileVideoMQ.matches
                    ? video.dataset.posterMobile
                    : video.dataset.posterDesktop;
                if (targetPoster && video.getAttribute('poster') !== targetPoster) {
                    video.setAttribute('poster', targetPoster);
                }

                if (reducedMotionMQ.matches) {
                    if (shouldReload) {
                        videosNeedingReload.add(video);
                    }
                    video.preload = 'none';
                    video.pause();
                    if (video.readyState > 0) {
                        video.currentTime = 0;
                    }
                    return;
                }

                const mustReload = shouldReload || videosNeedingReload.has(video);
                if (mustReload) {
                    videosNeedingReload.delete(video);
                    // Keep preload='none' during load() so Chromium doesn't fetch and abort the old source.
                    video.preload = 'none';
                    video.load();
                }

                video.preload = 'auto';
                video.play().catch(() => {});
            });
        };

        syncHeroVideo(false);
        mobileVideoMQ.addEventListener('change', () => syncHeroVideo(true));
        reducedMotionMQ.addEventListener('change', () => syncHeroVideo(false));
    }
});
