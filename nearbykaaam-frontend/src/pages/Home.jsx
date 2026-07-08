import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import LocalProBadge from "../components/LocalProBadge.jsx";
import { getCategories, getProviders } from "../api/marketplace.js";

const SERVICE_ICONS = {
  "appliance-repair": { icon: "🔧", subtitle: "Fix appliances fast" },
  "beauty-grooming": { icon: "💇", subtitle: "Personal care at home" },
  carpentry: { icon: "🪚", subtitle: "Custom woodwork" },
  cleaning: { icon: "🧹", subtitle: "Sparkling spaces" },
  electrical: { icon: "⚡", subtitle: "Safe wiring & repairs" },
  painting: { icon: "🎨", subtitle: "Fresh finishes" },
  plumbing: { icon: "🚰", subtitle: "Leaks fixed quickly" },
  "pest-control": { icon: "🐜", subtitle: "Pest-free homes" },
};

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [featuredProvider, setFeaturedProvider] = useState(null);
  const [searchCity, setSearchCity] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    getCategories()
      .then((data) => {
        if (isMounted) {
          setCategories(data);
        }
      })
      .catch(() => {
        if (isMounted) {
          setCategories([]);
        }
      });

    getProviders({ page_size: 1 })
      .then((data) => {
        if (isMounted) {
          setFeaturedProvider(data.results?.[0] ?? null);
        }
      })
      .catch(() => {
        if (isMounted) {
          setFeaturedProvider(null);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  function handleSearch(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (searchCity.trim()) {
      params.set("city", searchCity.trim());
    }
    navigate(`/providers${params.toString() ? `?${params.toString()}` : ""}`);
  }

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="hero-copy">
          <p className="eyebrow">Nearbykaaam</p>
          <h1>Find trusted local pros with clarity, confidence, and speed.</h1>
          <p className="hero-subtitle">
            Search nearby services, compare provider profiles, and preview jobs with live inspection before booking.
          </p>

          <form className="hero-search" onSubmit={handleSearch}>
            <input
              type="search"
              placeholder="Enter city or pincode"
              value={searchCity}
              onChange={(event) => setSearchCity(event.target.value)}
            />
            <button type="submit" className="primary-button">
              Find pros
            </button>
          </form>

          <div className="hero-badges">
            <LocalProBadge status="success">Live inspections</LocalProBadge>
            <LocalProBadge>Status updates</LocalProBadge>
            <LocalProBadge status="warning">Verified pros</LocalProBadge>
          </div>

          <div className="hero-stats">
            <div>
              <strong>4.8/5</strong>
              <span>average pro rating</span>
            </div>
            <div>
              <strong>1,200+</strong>
              <span>jobs completed</span>
            </div>
            <div>
              <strong>18 cities</strong>
              <span>covered nationwide</span>
            </div>
          </div>
        </div>

        {/* hero visual removed per design request */}
      </section>

      <section className="home-categories" aria-labelledby="category-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Services</p>
            <h2 id="category-heading">Popular service categories</h2>
          </div>
          <Link className="ghost-button" to="/providers">
            View all
          </Link>
        </div>

        <div className="category-rail">
          {categories.map((category) => {
            const meta = SERVICE_ICONS[category.slug] || {};
            return (
              <Link
                className="category-chip"
                key={category.id}
                to={`/providers?category=${category.slug}`}
              >
                <span className="category-icon" aria-hidden="true">
                  {meta.icon || "⭐"}
                </span>
                <div className="category-copy">
                  <strong>{category.name}</strong>
                  {meta.subtitle ? <span>{meta.subtitle}</span> : null}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="home-featured-provider" aria-labelledby="featured-provider-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Featured</p>
            <h2 id="featured-provider-heading">Top local pro of the week</h2>
          </div>
          <Link className="secondary-button" to="/providers">
            Browse pros
          </Link>
        </div>

        {featuredProvider ? (
          <Link className="featured-provider-card" to={`/providers/${featuredProvider.id}`}>
            <div className="featured-provider-photo">
              {featuredProvider.profile_photo_url ? (
                <img src={featuredProvider.profile_photo_url} alt={featuredProvider.full_name} />
              ) : (
                <span aria-hidden="true">{featuredProvider.full_name?.charAt(0) ?? "P"}</span>
              )}
            </div>

            <div className="featured-provider-copy">
              <strong>{featuredProvider.full_name}</strong>
              <p>
                {featuredProvider.bio ||
                  "Trusted local expert ready for your job with a transparent quote."}
              </p>
              <div className="featured-provider-meta">
                <span>{featuredProvider.categories?.[0]?.name || "Verified provider"}</span>
                <span>Rs. {featuredProvider.hourly_rate}/hr</span>
              </div>
            </div>
          </Link>
        ) : (
          <div className="featured-provider-card featured-provider-card--empty">
            <div className="featured-provider-photo">?</div>
            <div className="featured-provider-copy">
              <strong>No providers available yet</strong>
              <p>Browse providers to find the best match for your task.</p>
            </div>
          </div>
        )}
      </section>

      <section className="home-statistics" aria-labelledby="stats-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Performance</p>
            <h2 id="stats-heading">Built for fast, reliable booking</h2>
          </div>
        </div>

        <div className="stats-grid">
          <article>
            <strong>99.8%</strong>
            <p>On-time inspection scheduling</p>
          </article>
          <article>
            <strong>92%</strong>
            <p>Customer satisfaction score</p>
          </article>
          <article>
            <strong>48h</strong>
            <p>Average quote turnaround</p>
          </article>
          <article>
            <strong>24/7</strong>
            <p>Support for every booking</p>
          </article>
        </div>
      </section>

      <section className="home-testimonials" aria-labelledby="reviews-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Customer stories</p>
            <h2 id="reviews-heading">Loved by homeowners and pros alike</h2>
          </div>
        </div>

        <div className="testimonial-grid">
          <article>
            <p>
              “Nearbykaaam made hiring a plumber effortless. The live inspection meant there were no surprises on site.”
            </p>
            <strong>Priya, Mumbai</strong>
            <span>Plumbing</span>
          </article>
          <article>
            <p>
              “I compared three providers in minutes and felt confident booking the right one for my renovation.”
            </p>
            <strong>Ankit, Pune</strong>
            <span>Carpentry</span>
          </article>
          <article>
            <p>
              “The provider profiles are clear and the process is easy — exactly what I expect from a premium service.”
            </p>
            <strong>Rhea, Bangalore</strong>
            <span>Electrical</span>
          </article>
        </div>
      </section>

      <section className="home-faq" aria-labelledby="faq-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">FAQ</p>
            <h2 id="faq-heading">Common questions, answered</h2>
          </div>
        </div>

        <div className="faq-grid">
          <article>
            <strong>How do I book a provider?</strong>
            <p>Search by service or city, review provider details, then request a booking with a live inspection.</p>
          </article>
          <article>
            <strong>Can I compare provider ratings?</strong>
            <p>Yes — each provider profile shows verified ratings, services, and hourly pricing.</p>
          </article>
          <article>
            <strong>What if I need help?</strong>
            <p>Support is available throughout the booking process, so you can stay confident from start to finish.</p>
          </article>
        </div>
      </section>

      <section className="home-cta" aria-labelledby="cta-heading">
        <div className="cta-copy">
          <p className="eyebrow">Ready to get started?</p>
          <h2 id="cta-heading">Book your first trusted professional in minutes.</h2>
        </div>
        <div className="cta-actions">
          <Link className="primary-button" to="/providers">
            Browse pros
          </Link>
          <Link className="ghost-button" to="/signup">
            Create account
          </Link>
        </div>
      </section>

      <footer className="home-footer">
        <div className="footer-top">
          <div className="footer-brand">
            <strong>NearbyKaaam</strong>
            <p>Local service booking built for clarity, trust, and fast decisions.</p>
          </div>

          <div className="footer-links-grid">
            <div>
              <h3>Company</h3>
              <Link to="/about">About Us</Link>
              <Link to="/careers">Careers</Link>
              <Link to="/contact">Contact</Link>
              <Link to="/blog">Blog</Link>
            </div>
            <div>
              <h3>Services</h3>
              <Link to="/providers?category=plumbing">Plumbing</Link>
              <Link to="/providers?category=electrical">Electrical</Link>
              <Link to="/providers?category=cleaning">Cleaning</Link>
              <Link to="/providers?category=carpentry">Carpentry</Link>
              <Link to="/providers?category=painting">Painting</Link>
              <Link to="/providers?category=pest-control">Pest Control</Link>
            </div>
          </div>

          <div className="footer-newsletter">
            <h3>Newsletter</h3>
            <p>Get the latest pro updates, service tips, and booking advice.</p>
            <div className="newsletter-form">
              <input type="email" placeholder="Your email" aria-label="Email address" />
              <button type="button" className="primary-button">
                Subscribe
              </button>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© NearbyKaaam 2026</span>
          <span>Built with ❤️ in India</span>
        </div>
      </footer>
    </div>
  );
}
