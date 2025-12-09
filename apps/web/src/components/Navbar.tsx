"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { useRouter, usePathname } from "next/navigation";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    async function loadUser() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUser(user);
        const { data: profileData } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();
        if (profileData) setProfile(profileData);
      }
    }
    loadUser();
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  const navLinks = [
    { href: "/dashboard", label: "Dashboard", icon: "🏠" },
    { href: "/events/nearby", label: "Events Near You", icon: "📍" },
    { href: "/events/create", label: "Create Event", icon: "➕" },
    { href: "/meetups", label: "Meetups", icon: "🤝" },
  ];

  // Don't show navbar on login/signup pages
  if (pathname === "/login" || pathname === "/signup" || pathname === "/") {
    return null;
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-black/30 backdrop-blur-xl border-b border-white/10">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div 
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => router.push("/dashboard")}
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 flex items-center justify-center">
              <span className="text-white font-bold text-xl">R</span>
            </div>
            <span className="text-white font-bold text-xl hidden sm:block">Ronak</span>
          </div>

          {/* Nav Links - Desktop */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <button
                key={link.href}
                onClick={() => router.push(link.href)}
                className={`px-4 py-2 rounded-lg flex items-center gap-2 transition ${
                  pathname === link.href
                    ? "bg-purple-600/30 text-purple-300"
                    : "text-gray-400 hover:text-white hover:bg-white/10"
                }`}
              >
                <span>{link.icon}</span>
                <span className="text-sm font-medium">{link.label}</span>
              </button>
            ))}
          </div>

          {/* User Menu */}
          <div className="flex items-center gap-4">
            {/* Admin Link */}
            {profile?.is_admin && (
              <button
                onClick={() => router.push("/admin")}
                className="px-3 py-2 bg-red-500/20 text-red-400 rounded-lg text-sm font-medium hover:bg-red-500/30 transition hidden sm:block"
              >
                Admin
              </button>
            )}

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/10 transition"
              >
                <div className="w-9 h-9 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold">
                  {profile?.name?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || "?"}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-white text-sm font-medium">{profile?.name || "User"}</p>
                  <p className="text-gray-400 text-xs">{profile?.city || "Set location"}</p>
                </div>
                <svg
                  className={`w-4 h-4 text-gray-400 transition ${showDropdown ? "rotate-180" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Dropdown Menu */}
              {showDropdown && (
                <div className="absolute right-0 mt-2 w-56 bg-gray-900 rounded-xl border border-white/20 shadow-xl overflow-hidden">
                  <div className="p-4 border-b border-white/10">
                    <p className="text-white font-medium">{profile?.name || "User"}</p>
                    <p className="text-gray-400 text-sm truncate">{user?.email}</p>
                  </div>

                  {/* Mobile Nav Links */}
                  <div className="md:hidden border-b border-white/10">
                    {navLinks.map((link) => (
                      <button
                        key={link.href}
                        onClick={() => {
                          router.push(link.href);
                          setShowDropdown(false);
                        }}
                        className="w-full px-4 py-3 text-left text-gray-300 hover:bg-white/10 flex items-center gap-3"
                      >
                        <span>{link.icon}</span>
                        <span>{link.label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="p-2">
                    <button
                      onClick={() => {
                        router.push("/profile");
                        setShowDropdown(false);
                      }}
                      className="w-full px-4 py-3 text-left text-gray-300 hover:bg-white/10 rounded-lg flex items-center gap-3"
                    >
                      <span>👤</span>
                      <span>My Profile</span>
                    </button>

                    {profile?.is_admin && (
                      <button
                        onClick={() => {
                          router.push("/admin");
                          setShowDropdown(false);
                        }}
                        className="w-full px-4 py-3 text-left text-red-400 hover:bg-white/10 rounded-lg flex items-center gap-3 sm:hidden"
                      >
                        <span>⚙️</span>
                        <span>Admin Dashboard</span>
                      </button>
                    )}

                    <button
                      onClick={handleLogout}
                      className="w-full px-4 py-3 text-left text-red-400 hover:bg-red-500/10 rounded-lg flex items-center gap-3"
                    >
                      <span>🚪</span>
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}