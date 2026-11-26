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
    const mobileLinks = document.querySelectorAll('.mobile-menu-overlay a');

    const setMobileMenuState = (isOpen) => {
        mobileMenu.classList.toggle('open', isOpen);
        hamburger.classList.toggle('is-open', isOpen);
        header.classList.toggle('menu-open', isOpen);
        hamburger.setAttribute('aria-expanded', String(isOpen));
        hamburger.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
        document.body.style.overflow = isOpen ? 'hidden' : '';
    };

    hamburger.addEventListener('click', () => {
        setMobileMenuState(!mobileMenu.classList.contains('open'));
    });

    // Close menu when a link is clicked
    mobileLinks.forEach(link => {
        link.addEventListener('click', () => {
            setMobileMenuState(false);
        });
    });

    // Close menu on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && mobileMenu.classList.contains('open')) {
            setMobileMenuState(false);
            hamburger.focus();
        }
    });

    // 3. Scroll Spy for Navigation Links
    const sections = document.querySelectorAll('section');
    const navLinks = document.querySelectorAll('.desktop-only .nav-item');

    const observerOptions = {
        root: null,
        rootMargin: '-50% 0px -50% 0px', // Trigger when section is exactly in the middle of the screen
        threshold: 0
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const id = entry.target.getAttribute('id');
                
                // Remove active from all links
                navLinks.forEach(link => link.classList.remove('active'));
                
                // Add active to current section's link
                const activeLink = document.querySelector(`.desktop-only .nav-item[href="#${id}"]`);
                if (activeLink) {
                    activeLink.classList.add('active');
                }
            }
        });
    }, observerOptions);

    sections.forEach(section => {
        observer.observe(section);
    });
});
