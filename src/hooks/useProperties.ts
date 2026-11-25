"use client";

import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Property, PropertyFilters } from "../types";
import {
  getProperties as fetchProperties,
  getPropertyBySlug,
  searchProperties as fetchSearchProperties,
} from "../services/propertyService";
import { getFavorites as fetchFavorites, toggleFavorite as toggleFav } from "../services/leadService";
import { useAuth } from "@/components/providers/auth-provider";

export function useProperties() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchProperties()
      .then(setProperties)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return { properties, loading, error };
}

export function useProperty(slug: string) {
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    getPropertyBySlug(slug)
      .then((p) => {
        if (ignore) return;
        setProperty(p);
        setError(null);
      })
      .catch((err) => {
        if (ignore) return;
        setProperty(null);
        setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [slug]);

  return { property, loading, error };
}

export function useSearchProperties(filters: PropertyFilters) {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const filtersKey = JSON.stringify(filters);

  useEffect(() => {
    let ignore = false;
    fetchSearchProperties(filters)
      .then((p) => {
        if (ignore) return;
        setProperties(p);
        setError(null);
      })
      .catch((err) => {
        if (ignore) return;
        setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
    // La clé sérialisée évite de relancer la recherche à chaque rendu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey]);

  return { properties, loading, error };
}

type FavoritesCache = { owner: string; ids: string[] };

export function useFavorites(userIdArg?: string) {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const userId = userIdArg ?? user?.id;
  const [cache, setCache] = useState<FavoritesCache | null>(null);

  useEffect(() => {
    if (!userId) return;
    let ignore = false;
    fetchFavorites()
      .then((list) => {
        if (!ignore) setCache({ owner: userId, ids: list });
      })
      .catch(() => {
        if (!ignore) setCache({ owner: userId, ids: [] });
      });
    return () => {
      ignore = true;
    };
  }, [userId]);

  // Les favoris sont calculés à partir du cache : aucun état périmé
  // n'est affiché lors d'un changement ou d'une déconnexion de compte.
  const favorites = userId && cache?.owner === userId ? cache.ids : [];
  const loading = Boolean(userId) && cache?.owner !== userId;

  const toggleFavorite = async (propertyId: string) => {
    if (!userId) {
      router.push(`/login?next=${encodeURIComponent(pathname || "/")}`);
      return;
    }
    const updated = await toggleFav(propertyId);
    setCache({ owner: userId, ids: updated });
  };

  return { favorites, toggleFavorite, loading };
}
