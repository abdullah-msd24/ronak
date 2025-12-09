"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function NearbyEventsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [userCity, setUserCity] = useState("");
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCity, setSelectedCity] = useState("");
  const [cities, setCities] = useState<string[]>([]);

  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      setUser(user);

      // Get user profile for city
      const { data: profile } = await supabase
        .from("profiles")
        .select("city")
        .eq("id", user.id)
        .single();

      if (profile?.city) {
        setUserCity(profile.city);
        setSelectedCity(profile.city);
      }

      // Get all unique cities from events
      const { data: eventsData } = await supabase
        .from("events")
        .select("city")
        .not("city", "is", null);

      if (eventsData) {
        const uniqueCities = [...new Set(eventsData.map((e) => e.city))].filter(Boolean);
        setCities(uniqueCities as string[]);
      }

      setLoading(false);
    }
    loadData();
  }, [router]);

  useEffect(() => {
    if (selectedCity) {
      loadEventsForCity(selectedCity);
    }
  }, [selectedCity]);

  async function loadEventsForCity(city: string) {
    setLoading(true);
    const { data } = await supabase
      .from("events")
      .select(`
        *,
        organizer:profiles!organizer_id(name, email),
        community:communities(name),
        attendees:event_attendees(count)
      `)
      .ilike("city", `%${city}%`)
      .gte("date", new Date().toISOString())
      .order("date", { ascending: true });

    if (data) {
      setEvents(data);
    }
    setLoading(false);
  }

  async function handleRSVP(eventId: string) {
    if (!user) return;

    const { error } = await supabase.from("event_attendees").insert({
      event_id: eventId,
      user_id: user.id,
      rsvp_at: new Date().toISOString(),
    });

    if (!error) {
      loadEventsForCity(selectedCity);
    }
  }

  function formatDate(dateString: string) {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function getTimeUntil(dateString: string) {
    const eventDate = new Date(dateString);
    const now = new Date();
    const diff = eventDate.getTime() - now.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return "Today";
    if (days === 1) return "Tomorrow";
    if (days < 7) return `In ${days} days`;
    if (days < 30) return `In ${Math.floor(days / 7)} weeks`;
    return `In ${Math.floor(days / 30)} months`;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-black p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push("/dashboard")}
            className="text-purple-300 hover:text-white transition mb-2"
          >
            ← Back to Dashboard
          </button>
          <h1 className="text-4xl font-bold text-white">Events Near You</h1>
          <p className="text-purple-300 mt-2">
            Discover upcoming events in your city
          </p>
        </div>

        {/* City Selector */}
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20 mb-8">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl">📍</span>
              <span className="text-white font-medium">Your Location:</span>
            </div>
            
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-purple-500 min-w-[200px]"
            >
              <option value="">Select a city</option>
              {cities.map((city) => (
                <option key={city} value={city}>
                  {city} {city === userCity && "(Your city)"}
                </option>
              ))}
            </select>

            {!userCity && (
              <button
                onClick={() => router.push("/profile")}
                className="text-purple-400 hover:text-purple-300 text-sm underline"
              >
                Set your city in profile
              </button>
            )}
          </div>
        </div>

        {/* Events List */}
        {loading ? (
          <div className="text-center py-16">
            <div className="text-white text-xl">Loading events...</div>
          </div>
        ) : selectedCity ? (
          <div className="space-y-4">
            {events.length > 0 ? (
              events.map((event) => (
                <div
                  key={event.id}
                  className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20 hover:border-purple-500/50 transition"
                >
                  <div className="flex flex-col md:flex-row md:items-center gap-6">
                    {/* Date Badge */}
                    <div className="flex-shrink-0 w-20 h-20 bg-gradient-to-br from-purple-600 to-pink-600 rounded-xl flex flex-col items-center justify-center text-white">
                      <span className="text-2xl font-bold">
                        {new Date(event.date).getDate()}
                      </span>
                      <span className="text-xs uppercase">
                        {new Date(event.date).toLocaleString("en-US", { month: "short" })}
                      </span>
                    </div>

                    {/* Event Info */}
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-xs font-medium">
                          {getTimeUntil(event.date)}
                        </span>
                        {event.community && (
                          <span className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-xs">
                            {event.community.name}
                          </span>
                        )}
                      </div>

                      <h3 className="text-xl font-bold text-white mb-2">{event.title}</h3>
                      
                      <p className="text-gray-400 text-sm mb-3 line-clamp-2">
                        {event.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-4 text-sm text-gray-400">
                        <span className="flex items-center gap-1">
                          🕐 {formatDate(event.date)}
                        </span>
                        <span className="flex items-center gap-1">
                          📍 {event.venue}, {event.city}
                        </span>
                        <span className="flex items-center gap-1">
                          👥 {event.attendees?.[0]?.count || 0} attending
                          {event.max_attendees && ` / ${event.max_attendees} max`}
                        </span>
                      </div>
                    </div>

                    {/* RSVP Button */}
                    <div className="flex-shrink-0">
                      <button
                        onClick={() => handleRSVP(event.id)}
                        className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl text-white font-semibold hover:opacity-90 transition"
                      >
                        RSVP Now
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-16 bg-white/5 rounded-2xl border border-white/10">
                <p className="text-gray-400 text-lg mb-4">
                  No upcoming events in {selectedCity}
                </p>
                <button
                  onClick={() => router.push("/events/create")}
                  className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl text-white font-semibold hover:opacity-90 transition"
                >
                  Create the first event!
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-16 bg-white/5 rounded-2xl border border-white/10">
            <p className="text-gray-400 text-lg">
              Select a city above to see events
            </p>
          </div>
        )}
      </div>
    </div>
  );
}