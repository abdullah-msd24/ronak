"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function MeetupsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [meetups, setMeetups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "",
    city: "",
  });

  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      setUser(user);
      await loadMeetups();
    }
    loadData();
  }, [router]);

  async function loadMeetups() {
    setLoading(true);
    const { data } = await supabase
      .from("communities")
      .select(`
        *,
        members:community_members(count),
        events(count)
      `)
      .order("created_at", { ascending: false });

    if (data) {
      setMeetups(data);
    }
    setLoading(false);
  }

  async function handleCreateMeetup(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;

    const { error } = await supabase.from("communities").insert({
      name: formData.name,
      description: formData.description,
      category: formData.category,
      city: formData.city,
      created_by: user.id,
      created_at: new Date().toISOString(),
    });

    if (!error) {
      setShowCreateModal(false);
      setFormData({ name: "", description: "", category: "", city: "" });
      await loadMeetups();
    }
  }

  async function handleJoinMeetup(meetupId: string) {
    if (!user) return;

    const { error } = await supabase.from("community_members").insert({
      community_id: meetupId,
      user_id: user.id,
      joined_at: new Date().toISOString(),
    });

    if (!error) {
      await loadMeetups();
    }
  }

  const filteredMeetups = meetups.filter(
    (m) =>
      m.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const categories = ["Technology", "Sports", "Music", "Art", "Business", "Health", "Education", "Social"];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-black flex items-center justify-center">
        <div className="text-white text-xl">Loading meetups...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-black p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <button
              onClick={() => router.push("/dashboard")}
              className="text-purple-300 hover:text-white transition mb-2"
            >
              ← Back to Dashboard
            </button>
            <h1 className="text-4xl font-bold text-white">Meetup Groups</h1>
            <p className="text-purple-300 mt-2">Find and join groups that match your interests</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl text-white font-semibold hover:opacity-90 transition flex items-center gap-2"
          >
            <span className="text-xl">+</span> Create Meetup
          </button>
        </div>

        {/* Search */}
        <div className="mb-8">
          <input
            type="text"
            placeholder="Search by name, city, or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full max-w-md px-6 py-4 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-purple-500"
          />
        </div>

        {/* Meetups Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMeetups.map((meetup) => (
            <div
              key={meetup.id}
              className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20 hover:border-purple-500/50 transition group"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-white text-2xl font-bold">
                  {meetup.name?.charAt(0)?.toUpperCase()}
                </div>
                {meetup.category && (
                  <span className="px-3 py-1 bg-purple-500/30 rounded-full text-purple-300 text-xs">
                    {meetup.category}
                  </span>
                )}
              </div>

              <h3 className="text-xl font-bold text-white mb-2 group-hover:text-purple-300 transition">
                {meetup.name}
              </h3>

              <p className="text-gray-400 text-sm mb-4 line-clamp-2">
                {meetup.description || "No description"}
              </p>

              <div className="flex items-center gap-4 text-sm text-gray-400 mb-4">
                {meetup.city && (
                  <span className="flex items-center gap-1">
                    📍 {meetup.city}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  👥 {meetup.members?.[0]?.count || 0} members
                </span>
                <span className="flex items-center gap-1">
                  📅 {meetup.events?.[0]?.count || 0} events
                </span>
              </div>

              <button
                onClick={() => handleJoinMeetup(meetup.id)}
                className="w-full py-3 bg-white/10 hover:bg-purple-600 rounded-lg text-white font-medium transition"
              >
                Join Group
              </button>
            </div>
          ))}
        </div>

        {filteredMeetups.length === 0 && (
          <div className="text-center py-16">
            <p className="text-gray-400 text-lg">No meetups found</p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="mt-4 text-purple-400 hover:text-purple-300"
            >
              Create the first one!
            </button>
          </div>
        )}

        {/* Create Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
            <div className="bg-gray-900 rounded-2xl p-8 w-full max-w-lg border border-white/20">
              <h2 className="text-2xl font-bold text-white mb-6">Create New Meetup Group</h2>

              <form onSubmit={handleCreateMeetup} className="space-y-4">
                <div>
                  <label className="text-purple-300 text-sm">Group Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full mt-1 px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white focus:outline-none focus:border-purple-500"
                    placeholder="Enter group name"
                  />
                </div>

                <div>
                  <label className="text-purple-300 text-sm">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full mt-1 px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white focus:outline-none focus:border-purple-500 h-24 resize-none"
                    placeholder="What's this group about?"
                  />
                </div>

                <div>
                  <label className="text-purple-300 text-sm">Category *</label>
                  <select
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full mt-1 px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white focus:outline-none focus:border-purple-500"
                  >
                    <option value="">Select category</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-purple-300 text-sm">City *</label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full mt-1 px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white focus:outline-none focus:border-purple-500"
                    placeholder="Where is this group based?"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg text-white font-semibold hover:opacity-90 transition"
                  >
                    Create Group
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 py-3 bg-white/10 rounded-lg text-white font-semibold hover:bg-white/20 transition"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
