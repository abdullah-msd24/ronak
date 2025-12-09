"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [upcomingEvents, setUpcomingEvents] = useState<any[]>([]);
  const [myMeetups, setMyMeetups] = useState<any[]>([]);
  const [stats, setStats] = useState({
    eventsAttending: 0,
    meetupsJoined: 0,
    eventsCreated: 0,
  });

  useEffect(() => {
    async function loadDashboard() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      setUser(user);

      // Load profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (profileData) setProfile(profileData);

      // Load upcoming events (user's city or all)
      const { data: eventsData } = await supabase
        .from("events")
        .select(`
          *,
          community:communities(name),
          attendees:event_attendees(count)
        `)
        .gte("date", new Date().toISOString())
        .order("date", { ascending: true })
        .limit(5);

      if (eventsData) setUpcomingEvents(eventsData);

      // Load user's meetups
      const { data: membershipData } = await supabase
        .from("community_members")
        .select(`
          community:communities(*)
        `)
        .eq("user_id", user.id)
        .limit(4);

      if (membershipData) {
        setMyMeetups(membershipData.map((m: any) => m.community));
      }

      // Load stats
      const [attendingRes, joinedRes, createdRes] = await Promise.all([
        supabase.from("event_attendees").select("*", { count: "exact" }).eq("user_id", user.id),
        supabase.from("community_members").select("*", { count: "exact" }).eq("user_id", user.id),
        supabase.from("events").select("*", { count: "exact" }).eq("organizer_id", user.id),
      ]);

      setStats({
        eventsAttending: attendingRes.count || 0,
        meetupsJoined: joinedRes.count || 0,
        eventsCreated: createdRes.count || 0,
      });

      setLoading(false);
    }
    loadDashboard();
  }, [router]);

  function formatDate(dateString: string) {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  }

  function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-black flex items-center justify-center pt-16">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-black pt-20 pb-10 px-6">
      <div className="max-w-7xl mx-auto">
        {/* Welcome Section */}
        <div className="mb-10">
          <h1 className="text-4xl font-bold text-white mb-2">
            {getGreeting()}, {profile?.name || "there"}! 👋
          </h1>
          <p className="text-purple-300 text-lg">
            {profile?.city 
              ? `Here's what's happening in ${profile.city} and beyond`
              : "Complete your profile to see events near you"}
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          {[
            { label: "Events Attending", value: stats.eventsAttending, icon: "🎫", color: "from-purple-500 to-pink-500" },
            { label: "Meetups Joined", value: stats.meetupsJoined, icon: "🤝", color: "from-blue-500 to-cyan-500" },
            { label: "Events Created", value: stats.eventsCreated, icon: "✨", color: "from-green-500 to-emerald-500" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20 hover:border-purple-500/50 transition"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm mb-1">{stat.label}</p>
                  <p className="text-4xl font-bold text-white">{stat.value}</p>
                </div>
                <div className={`w-14 h-14 rounded-xl bg-gradient-to-r ${stat.color} flex items-center justify-center text-2xl`}>
                  {stat.icon}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {[
            { label: "Create Event", icon: "➕", href: "/events/create", color: "from-purple-600 to-pink-600" },
            { label: "Find Events", icon: "🔍", href: "/events/nearby", color: "from-blue-600 to-cyan-600" },
            { label: "Browse Meetups", icon: "🤝", href: "/meetups", color: "from-green-600 to-emerald-600" },
            { label: "My Profile", icon: "👤", href: "/profile", color: "from-orange-600 to-yellow-600" },
          ].map((action) => (
            <button
              key={action.label}
              onClick={() => router.push(action.href)}
              className={`bg-gradient-to-r ${action.color} rounded-xl p-5 text-white font-semibold hover:opacity-90 transition flex flex-col items-center gap-2`}
            >
              <span className="text-3xl">{action.icon}</span>
              <span>{action.label}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Upcoming Events */}
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Upcoming Events</h2>
              <button
                onClick={() => router.push("/events/nearby")}
                className="text-purple-400 hover:text-purple-300 text-sm"
              >
                View All →
              </button>
            </div>

            {upcomingEvents.length > 0 ? (
              <div className="space-y-4">
                {upcomingEvents.map((event) => (
                  <div
                    key={event.id}
                    className="flex items-center gap-4 p-4 bg-white/5 rounded-xl hover:bg-white/10 transition cursor-pointer"
                  >
                    <div className="w-14 h-14 bg-gradient-to-br from-purple-600 to-pink-600 rounded-xl flex flex-col items-center justify-center text-white flex-shrink-0">
                      <span className="text-lg font-bold leading-none">
                        {new Date(event.date).getDate()}
                      </span>
                      <span className="text-xs uppercase">
                        {new Date(event.date).toLocaleString("en-US", { month: "short" })}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-white font-semibold truncate">{event.title}</h3>
                      <p className="text-gray-400 text-sm">
                        📍 {event.city} • 👥 {event.attendees?.[0]?.count || 0} attending
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-400 mb-4">No upcoming events</p>
                <button
                  onClick={() => router.push("/events/create")}
                  className="text-purple-400 hover:text-purple-300"
                >
                  Create the first one!
                </button>
              </div>
            )}
          </div>

          {/* My Meetups */}
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">My Meetups</h2>
              <button
                onClick={() => router.push("/meetups")}
                className="text-purple-400 hover:text-purple-300 text-sm"
              >
                Explore →
              </button>
            </div>

            {myMeetups.length > 0 ? (
              <div className="grid grid-cols-2 gap-4">
                {myMeetups.map((meetup) => (
                  <div
                    key={meetup.id}
                    className="p-4 bg-white/5 rounded-xl hover:bg-white/10 transition cursor-pointer"
                  >
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-white text-xl font-bold mb-3">
                      {meetup.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <h3 className="text-white font-semibold truncate">{meetup.name}</h3>
                    <p className="text-gray-400 text-sm truncate">
                      {meetup.category || "General"}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-400 mb-4">You haven't joined any meetups</p>
                <button
                  onClick={() => router.push("/meetups")}
                  className="text-purple-400 hover:text-purple-300"
                >
                  Find meetups to join!
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Profile Completion Prompt */}
        {(!profile?.name || !profile?.city) && (
          <div className="mt-8 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-2xl p-6 border border-purple-500/30">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-white font-bold text-lg mb-1">Complete Your Profile</h3>
                <p className="text-gray-400">Add your name and city to get personalized event recommendations</p>
              </div>
              <button
                onClick={() => router.push("/profile")}
                className="px-6 py-3 bg-white/20 hover:bg-white/30 rounded-xl text-white font-semibold transition"
              >
                Complete Profile
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}