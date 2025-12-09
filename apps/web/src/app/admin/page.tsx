"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  
  // Stats
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalEvents: 0,
    totalMeetups: 0,
    totalMessages: 0,
  });
  
  // Data
  const [users, setUsers] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [meetups, setMeetups] = useState<any[]>([]);

  useEffect(() => {
    async function loadAdmin() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      setUser(user);

      // Check if user is admin
      const { data: profile } = await supabase
        .from("profiles")
        .select("is_admin")
        .eq("id", user.id)
        .single();

      if (!profile?.is_admin) {
        router.push("/dashboard");
        return;
      }

      setIsAdmin(true);
      await loadAllData();
      setLoading(false);
    }
    loadAdmin();
  }, [router]);

  async function loadAllData() {
    // Load stats
    const [usersRes, eventsRes, meetupsRes, messagesRes] = await Promise.all([
      supabase.from("profiles").select("*", { count: "exact" }),
      supabase.from("events").select("*", { count: "exact" }),
      supabase.from("communities").select("*", { count: "exact" }),
      supabase.from("messages").select("*", { count: "exact" }),
    ]);

    setStats({
      totalUsers: usersRes.count || 0,
      totalEvents: eventsRes.count || 0,
      totalMeetups: meetupsRes.count || 0,
      totalMessages: messagesRes.count || 0,
    });

    // Load detailed data
    if (usersRes.data) setUsers(usersRes.data);
    if (eventsRes.data) setEvents(eventsRes.data);
    if (meetupsRes.data) setMeetups(meetupsRes.data);
  }

  async function handleDeleteUser(userId: string) {
    if (!confirm("Are you sure you want to delete this user?")) return;
    
    const { error } = await supabase
      .from("profiles")
      .delete()
      .eq("id", userId);

    if (!error) {
      setUsers(users.filter((u) => u.id !== userId));
      setStats({ ...stats, totalUsers: stats.totalUsers - 1 });
    }
  }

  async function handleDeleteEvent(eventId: string) {
    if (!confirm("Are you sure you want to delete this event?")) return;
    
    const { error } = await supabase
      .from("events")
      .delete()
      .eq("id", eventId);

    if (!error) {
      setEvents(events.filter((e) => e.id !== eventId));
      setStats({ ...stats, totalEvents: stats.totalEvents - 1 });
    }
  }

  async function handleDeleteMeetup(meetupId: string) {
    if (!confirm("Are you sure you want to delete this meetup?")) return;
    
    const { error } = await supabase
      .from("communities")
      .delete()
      .eq("id", meetupId);

    if (!error) {
      setMeetups(meetups.filter((m) => m.id !== meetupId));
      setStats({ ...stats, totalMeetups: stats.totalMeetups - 1 });
    }
  }

  async function handleToggleAdmin(userId: string, currentStatus: boolean) {
    const { error } = await supabase
      .from("profiles")
      .update({ is_admin: !currentStatus })
      .eq("id", userId);

    if (!error) {
      setUsers(users.map((u) => 
        u.id === userId ? { ...u, is_admin: !currentStatus } : u
      ));
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-black flex items-center justify-center">
        <div className="text-white text-xl">Loading admin dashboard...</div>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-black">
      {/* Sidebar */}
      <div className="fixed left-0 top-0 h-full w-64 bg-black/50 backdrop-blur-lg border-r border-white/10 p-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
          <p className="text-gray-400 text-sm">Manage your platform</p>
        </div>

        <nav className="space-y-2">
          {[
            { id: "overview", label: "Overview", icon: "📊" },
            { id: "users", label: "Users", icon: "👥" },
            { id: "events", label: "Events", icon: "📅" },
            { id: "meetups", label: "Meetups", icon: "🤝" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                activeTab === tab.id
                  ? "bg-purple-600 text-white"
                  : "text-gray-400 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        <div className="absolute bottom-6 left-6 right-6">
          <button
            onClick={() => router.push("/dashboard")}
            className="w-full px-4 py-3 bg-white/10 rounded-lg text-gray-400 hover:text-white transition"
          >
            ← Back to Dashboard
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-8">
        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div>
            <h2 className="text-3xl font-bold text-white mb-8">Dashboard Overview</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {[
                { label: "Total Users", value: stats.totalUsers, icon: "👥", color: "from-blue-500 to-cyan-500" },
                { label: "Total Events", value: stats.totalEvents, icon: "📅", color: "from-purple-500 to-pink-500" },
                { label: "Total Meetups", value: stats.totalMeetups, icon: "🤝", color: "from-green-500 to-emerald-500" },
                { label: "Total Messages", value: stats.totalMessages, icon: "💬", color: "from-orange-500 to-yellow-500" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20"
                >
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${stat.color} flex items-center justify-center text-2xl mb-4`}>
                    {stat.icon}
                  </div>
                  <p className="text-gray-400 text-sm">{stat.label}</p>
                  <p className="text-3xl font-bold text-white">{stat.value}</p>
                </div>
              ))}
            </div>

            {/* Recent Activity */}
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
              <h3 className="text-xl font-bold text-white mb-4">Recent Events</h3>
              <div className="space-y-3">
                {events.slice(0, 5).map((event) => (
                  <div key={event.id} className="flex items-center justify-between py-3 border-b border-white/10">
                    <div>
                      <p className="text-white font-medium">{event.title}</p>
                      <p className="text-gray-400 text-sm">{event.city} • {new Date(event.date).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === "users" && (
          <div>
            <h2 className="text-3xl font-bold text-white mb-8">Manage Users</h2>
            
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 overflow-hidden">
              <table className="w-full">
                <thead className="bg-white/5">
                  <tr>
                    <th className="text-left text-gray-400 font-medium px-6 py-4">User</th>
                    <th className="text-left text-gray-400 font-medium px-6 py-4">City</th>
                    <th className="text-left text-gray-400 font-medium px-6 py-4">Role</th>
                    <th className="text-left text-gray-400 font-medium px-6 py-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-t border-white/10">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold">
                            {u.name?.charAt(0)?.toUpperCase() || u.email?.charAt(0)?.toUpperCase()}
                          </div>
                          <div>
                            <p className="text-white font-medium">{u.name || "No name"}</p>
                            <p className="text-gray-400 text-sm">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-300">{u.city || "Not set"}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs ${
                          u.is_admin ? "bg-purple-500/30 text-purple-300" : "bg-gray-500/30 text-gray-300"
                        }`}>
                          {u.is_admin ? "Admin" : "User"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleToggleAdmin(u.id, u.is_admin)}
                            className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-lg text-sm hover:bg-blue-500/30 transition"
                          >
                            {u.is_admin ? "Remove Admin" : "Make Admin"}
                          </button>
                          <button
                            onClick={() => handleDeleteUser(u.id)}
                            className="px-3 py-1 bg-red-500/20 text-red-400 rounded-lg text-sm hover:bg-red-500/30 transition"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Events Tab */}
        {activeTab === "events" && (
          <div>
            <h2 className="text-3xl font-bold text-white mb-8">Manage Events</h2>
            
            <div className="grid gap-4">
              {events.map((event) => (
                <div
                  key={event.id}
                  className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20 flex items-center justify-between"
                >
                  <div>
                    <h3 className="text-white font-bold text-lg">{event.title}</h3>
                    <p className="text-gray-400 text-sm">
                      📍 {event.venue}, {event.city} • 📅 {new Date(event.date).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteEvent(event.id)}
                    className="px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Meetups Tab */}
        {activeTab === "meetups" && (
          <div>
            <h2 className="text-3xl font-bold text-white mb-8">Manage Meetups</h2>
            
            <div className="grid gap-4">
              {meetups.map((meetup) => (
                <div
                  key={meetup.id}
                  className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20 flex items-center justify-between"
                >
                  <div>
                    <h3 className="text-white font-bold text-lg">{meetup.name}</h3>
                    <p className="text-gray-400 text-sm">
                      📍 {meetup.city} • 🏷️ {meetup.category || "No category"}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteMeetup(meetup.id)}
                    className="px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}