import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { getCategories, getProviders } from "../api/marketplace.js";
import EmptyState from "../components/EmptyState.jsx";
import SkeletonCard from "../components/SkeletonCard.jsx";


export default function Providers() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [providers, setProviders] = useState([]);
  const [count, setCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState({
    category: searchParams.get("category") ?? "",
    city: searchParams.get("city") ?? "",
    min_rating: searchParams.get("min_rating") ?? "0",
  });

  const activeParams = useMemo(() => {
    const params = {};
    if (filters.category) {
      params.category = filters.category;
    }
    if (filters.city.trim()) {
      params.city = filters.city.trim();
    }
    if (Number(filters.min_rating) > 0) {
      params.min_rating = filters.min_rating;
    }
    return params;
  }, [filters]);

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    const nextParams = new URLSearchParams();
    Object.entries(activeParams).forEach(([key, value]) => {
      nextParams.set(key, value);
    });
    setSearchParams(nextParams, { replace: true });

    setIsLoading(true);
    getProviders(activeParams)
      .then((data) => {
        setProviders(data.results ?? []);
        setCount(data.count ?? 0);
      })
      .catch(() => {
        setProviders([]);
        setCount(0);
      })
      .finally(() => setIsLoading(false));
  }, [activeParams, setSearchParams]);

  function updateFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }));
  }

  return (
    <section className="providers-page">
      <aside className="filter-sidebar">
        <div>
          <p className="eyebrow">Filters</p>
          <h1>Providers</h1>
        </div>

        <label className="form-field">
          <span>City or pincode</span>
          <input
            type="text"
            value={filters.city}
            onChange={(event) => updateFilter("city", event.target.value)}
            placeholder="Mumbai, 400001"
          />
        </label>

        <fieldset className="filter-group">
          <legend>Category</legend>
          <div className="filter-chip-grid">
            <label className={filters.category === "" ? "filter-chip filter-chip--active" : "filter-chip"}>
              <input
                type="radio"
                name="category"
                checked={!filters.category}
                onChange={() => updateFilter("category", "")}
              />
              <span>All categories</span>
            </label>
            {categories.map((category) => (
              <label
                className={
                  filters.category === category.slug
                    ? "filter-chip filter-chip--active"
                    : "filter-chip"
                }
                key={category.id}
              >
                <input
                  type="radio"
                  name="category"
                  checked={filters.category === category.slug}
                  onChange={() => updateFilter("category", category.slug)}
                />
                <span>{category.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="rating-filter">
          <div className="rating-filter-heading">
            <span>Minimum rating</span>
            <strong>{filters.min_rating}</strong>
          </div>
          <input
            type="range"
            min="0"
            max="5"
            step="0.5"
            value={filters.min_rating}
            onChange={(event) => updateFilter("min_rating", event.target.value)}
          />
        </label>
      </aside>

      <div className="provider-results">
        <div className="results-heading">
          <p>{isLoading ? "Searching providers..." : `${count} providers found`}</p>
        </div>

        <div className="provider-grid">
          {isLoading
            ? Array.from({ length: 6 }).map((item) => <SkeletonCard key={item} />)
            : providers.map((provider) => (
                <Link className="provider-card" key={provider.id} to={`/providers/${provider.id}`}>
                  <div className="provider-photo">
                    {provider.profile_photo_url ? (
                      <img src={provider.profile_photo_url} alt="" />
                    ) : (
                      <span>{provider.full_name?.slice(0, 1) ?? "P"}</span>
                    )}
                  </div>
                  <div className="provider-card-body">
                    <div>
                      <h2>{provider.full_name}</h2>
                      <p>{provider.service_area || "Service area not set"}</p>
                    </div>
                    <div className="category-tags">
                      {(provider.categories ?? []).slice(0, 3).map((category) => (
                        <span key={category.id}>{category.name}</span>
                      ))}
                    </div>
                    <div className="provider-meta">
                      <strong>{Number(provider.avg_rating).toFixed(1)} rating</strong>
                      <span>Rs. {provider.hourly_rate}/hr</span>
                    </div>
                  </div>
                </Link>
              ))}
        </div>

        {!isLoading && providers.length === 0 ? (
          <EmptyState
            title="No providers found"
            description="Try a different category, city, or rating filter."
            actionLabel="Reset filters"
            onAction={() => setFilters({ category: "", city: "", min_rating: "0" })}
          />
        ) : null}
      </div>
    </section>
  );
}
