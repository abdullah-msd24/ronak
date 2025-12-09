"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";

export default function Home() {
  const [activeTab, setActiveTab] = useState("home");
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    };
    getUser();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-blue-600">RONAK</h1>
          <nav className="flex gap-6">
            <button onClick={() => setActiveTab("home")} className={`${activeTab === "home" ? "text-blue-600 font-semibold" : "text-gray-600"}`}>Home</button>
            <button onClick={() => setActiveTab("communities")} className={`${activeTab === "communities" ? "text-blue-600 font-semibold" : "text-gray-600"}`}>Communities</button>
            <button onClick={() => setActiveTab("events")} className={`${activeTab === "events" ? "text-blue-600 font-semibold" : "text-gray-600"}`}>Events</button>
            <button onClick={() => setActiveTab("chat")} className={`${activeTab === "chat" ? "text-blue-600 font-semibold" : "text-gray-600"}`}>Chat</button>
          </nav>
          <div className="flex gap-3">
            {user ? (
              <>
                <span className="px-4 py-2 text-gray-600">{user.user_metadata?.full_name || user.email}</span>
                <button onClick={handleLogout} className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600">Logout</button>
              </>
            ) : (
              <>
                <Link href="/login" className="px-4 py-2 text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50">Login</Link>
                <Link href="/signup" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Sign Up</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {activeTab === "home" && <HomeSection />}
        {activeTab === "communities" && <CommunitiesSection user={user} />}
        {activeTab === "events" && <EventsSection user={user} />}
        {activeTab === "chat" && <ChatSection user={user} />}
      </main>

      <footer className="bg-gray-800 text-white py-8 mt-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p>&copy; 2025 RONAK. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

function HomeSection() {
  return (
    <div>
      <section className="text-center py-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl text-white mb-8">
        <h2 className="text-4xl font-bold mb-4">Connect with Your Community</h2>
        <p className="text-xl mb-8">Join events, meet people, and build lasting connections</p>
        <Link href="/signup" className="px-8 py-3 bg-white text-blue-600 font-semibold rounded-lg hover:bg-gray-100 inline-block">Get Started</Link>
      </section>

      <section className="grid md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <div className="text-3xl mb-4">👥</div>
          <h3 className="text-xl font-semibold mb-2">Communities</h3>
          <p className="text-gray-600">Join groups that match your interests.</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <div className="text-3xl mb-4">📅</div>
          <h3 className="text-xl font-semibold mb-2">Events</h3>
          <p className="text-gray-600">Discover and attend local events.</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <div className="text-3xl mb-4">💬</div>
          <h3 className="text-xl font-semibold mb-2">Chat</h3>
          <p className="text-gray-600">Real-time messaging with your community.</p>
        </div>
      </section>
    </div>
  );
}

function CommunitiesSection({ user }: { user: any }) {
  const [communities, setCommunities] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchCommunities();
  }, []);

  const fetchCommunities = async () => {
    const { data } = await supabase.from("communities").select("*").order("created_at", { ascending: false });
    if (data) setCommunities(data);
  };

  const createCommunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      alert("Please login first!");
      return;
    }
    setLoading(true);
    
    const { error } = await supabase.from("communities").insert({
      name,
      description,
      created_by: user.id,
      members_count: 1
    });

    if (!error) {
      setName("");
      setDescription("");
      setShowForm(false);
      fetchCommunities();
    }
    setLoading(false);
  };

  const joinCommunity = async (communityId: string) => {
    if (!user) {
      alert("Please login first!");
      return;
    }

    await supabase.from("community_members").insert({
      community_id: communityId,
      user_id: user.id
    });

    await supabase.from("communities").update({ 
      members_count: communities.find(c => c.id === communityId)?.members_count + 1 
    }).eq("id", communityId);

    fetchCommunities();
    alert("Joined successfully!");
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Communities</h2>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
          {showForm ? "Cancel" : "Create Community"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={createCommunity} className="bg-white p-6 rounded-xl shadow-sm border mb-6">
          <h3 className="text-xl font-semibold mb-4">Create New Community</h3>
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">Community Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter community name"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Describe your community"
              rows={3}
            />
          </div>
          <button type="submit" disabled={loading} className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">
            {loading ? "Creating..." : "Create Community"}
          </button>
        </form>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {communities.length === 0 ? (
          <p className="text-gray-500">No communities yet. Create the first one!</p>
        ) : (
          communities.map((community) => (
            <div key={community.id} className="bg-white p-6 rounded-xl shadow-sm border hover:shadow-md transition">
              <h3 className="text-xl font-semibold mb-2">{community.name}</h3>
              <p className="text-gray-600 mb-3">{community.description}</p>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">{community.members_count} members</span>
                <button onClick={() => joinCommunity(community.id)} className="px-4 py-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200">Join</button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function EventsSection({ user }: { user: any }) {
  const [events, setEvents] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    const { data } = await supabase.from("events").select("*").order("date", { ascending: true });
    if (data) setEvents(data);
  };

  const createEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      alert("Please login first!");
      return;
    }
    setLoading(true);

    const { error } = await supabase.from("events").insert({
      title,
      description,
      date,
      location,
      created_by: user.id,
      attendees_count: 0
    });

    if (!error) {
      setTitle("");
      setDescription("");
      setDate("");
      setLocation("");
      setShowForm(false);
      fetchEvents();
    }
    setLoading(false);
  };

  const rsvpEvent = async (eventId: string) => {
    if (!user) {
      alert("Please login first!");
      return;
    }

    await supabase.from("event_attendees").insert({
      event_id: eventId,
      user_id: user.id
    });

    await supabase.from("events").update({
      attendees_count: events.find(e => e.id === eventId)?.attendees_count + 1
    }).eq("id", eventId);

    fetchEvents();
    alert("RSVP confirmed!");
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Upcoming Events</h2>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
          {showForm ? "Cancel" : "Create Event"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={createEvent} className="bg-white p-6 rounded-xl shadow-sm border mb-6">
          <h3 className="text-xl font-semibold mb-4">Create New Event</h3>
          <div className="grid md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium mb-1">Event Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter event title"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter location"
                required
              />
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">Date & Time</label>
            <input
              type="datetime-local"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Describe your event"
              rows={3}
            />
          </div>
          <button type="submit" disabled={loading} className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">
            {loading ? "Creating..." : "Create Event"}
          </button>
        </form>
      )}

      <div className="space-y-4">
        {events.length === 0 ? (
          <p className="text-gray-500">No events yet. Create the first one!</p>
        ) : (
          events.map((event) => (
            <div key={event.id} className="bg-white p-6 rounded-xl shadow-sm border flex justify-between items-center">
              <div>
                <h3 className="text-xl font-semibold">{event.title}</h3>
                <p className="text-gray-600">{new Date(event.date).toLocaleDateString()} • {event.location}</p>
                <p className="text-sm text-gray-500">{event.attendees_count} attending</p>
              </div>
              <button onClick={() => rsvpEvent(event.id)} className="px-4 py-2 bg-green-100 text-green-600 rounded-lg hover:bg-green-200">RSVP</button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function ChatSection({ user }: { user: any }) {
  const [messages, setMessages] = useState<any[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchMessages();
    
    const channel = supabase
      .channel("messages")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
        setMessages((prev) => [...prev, payload.new]);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchMessages = async () => {
    const { data } = await supabase.from("messages").select("*").order("created_at", { ascending: true }).limit(50);
    if (data) setMessages(data);
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      alert("Please login first!");
      return;
    }
    if (!message.trim()) return;

    await supabase.from("messages").insert({
      content: message,
      user_id: user.id,
      user_name: user.user_metadata?.full_name || user.email
    });

    setMessage("");
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border h-[600px] flex flex-col">
      <div className="p-4 border-b">
        <h2 className="text-xl font-semibold">Community Chat</h2>
      </div>
      <div className="flex-1 p-4 overflow-y-auto space-y-4">
        {messages.length === 0 ? (
          <p className="text-gray-500 text-center">No messages yet. Start the conversation!</p>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="flex gap-3">
              <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
                {msg.user_name?.[0]?.toUpperCase() || "U"}
              </div>
              <div>
                <div className="flex gap-2 items-center">
                  <span className="font-semibold">{msg.user_name || "User"}</span>
                  <span className="text-xs text-gray-500">{new Date(msg.created_at).toLocaleTimeString()}</span>
                </div>
                <p className="text-gray-700">{msg.content}</p>
              </div>
            </div>
          ))
        )}
      </div>
      <form onSubmit={sendMessage} className="p-4 border-t flex gap-2">
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={user ? "Type a message..." : "Login to chat..."}
          className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          disabled={!user}
        />
        <button type="submit" disabled={!user} className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">Send</button>
      </form>
    </div>
  );
}