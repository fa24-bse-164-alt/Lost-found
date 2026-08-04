import React, { useState } from 'react';
import { ScreenId, TransitionType } from '../../types';
import { BottomNav } from '../BottomNav';

interface HelpCenterScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
}

export const HelpCenterScreen: React.FC<HelpCenterScreenProps> = ({ onNavigate }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const faqs = [
    {
      question: 'How do I report a lost item on campus?',
      answer:
        'Tap the "+" button or "Post" in the bottom navigation. Select "Lost", fill in details such as item title, category, description, last known location, and upload photo if available. Tap "Publish Post".',
    },
    {
      question: 'How do I report an item I found?',
      answer:
        'Go to the Post screen, switch to "Found" mode, and provide clear details and photos of the item. Hand it over to the nearest Campus Safety desk if possible.',
    },
    {
      question: 'Is my phone number kept private?',
      answer:
        'Yes! Privacy protection is enabled by default. Other users can message you directly through the in-app chat system without seeing your phone number.',
    },
    {
      question: 'How do I contact the person who posted an item?',
      answer:
        'Click on any item post to view details, then tap the "Message Owner" button at the bottom to start a safe in-app conversation.',
    },
    {
      question: 'Where is the main University Lost & Found desk?',
      answer:
        'The main physical Lost & Found office is located at the Student Union Building, Room 102 (Ground Floor). Open Mon-Fri, 8 AM - 5 PM.',
    },
    {
      question: 'What happens if an item remains unclaimed?',
      answer:
        'High-value physical items (laptops, keys, wallets) are safely stored at Campus Security for up to 180 days according to university policy.',
    },
  ];

  const filteredFaqs = faqs.filter(
    (faq) =>
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="bg-[#f8f9ff] text-[#0b1c30] min-h-screen font-sans antialiased pb-28">
      {/* Header */}
      <header className="fixed top-0 w-full z-40 bg-white/80 backdrop-blur-xl shadow-sm h-14 flex items-center justify-between px-4 border-b border-slate-200/50 max-w-2xl left-1/2 -translate-x-1/2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('profile', 'push_back')}
            className="p-1 rounded-full text-[#002045] hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Back"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <span className="material-symbols-outlined text-[#002045]">help</span>
          <h1 className="text-lg font-bold text-[#002045]">Help Center & Guide</h1>
        </div>
      </header>

      <main className="pt-20 px-4 max-w-2xl mx-auto space-y-6">
        {/* Banner Section */}
        <section className="bg-[#002045] text-white p-6 rounded-2xl shadow-md space-y-3 relative overflow-hidden">
          <div className="relative z-10 space-y-1">
            <span className="bg-[#fed65b] text-[#745c00] text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
              User Assistance
            </span>
            <h2 className="text-2xl font-bold text-white pt-2">How can we help you today?</h2>
            <p className="text-slate-300 text-xs leading-relaxed">
              Find quick answers, learn how to use the platform, or get support for your lost belongings.
            </p>
          </div>

          {/* Help Search Bar */}
          <div className="relative pt-2 z-10">
            <span className="material-symbols-outlined absolute left-3 top-1/2 text-[#74777f]">
              search
            </span>
            <input
              type="text"
              className="w-full h-11 pl-10 pr-4 bg-white text-[#0b1c30] rounded-xl text-sm placeholder:text-[#74777f] outline-none shadow-sm focus:ring-2 focus:ring-[#fed65b]"
              placeholder="Search help articles or questions..."
              value={searchQuery}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
            />
          </div>
        </section>

        {/* Step-by-Step Platform Guides */}
        <section className="space-y-3">
          <h3 className="font-bold text-lg text-[#002045] px-1">Quick Platform Guides</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Guide 1 */}
            <div className="bg-white p-4 rounded-xl border border-slate-200/60 shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-lg bg-[#d6e3ff] flex items-center justify-center text-[#002045]">
                <span className="material-symbols-outlined">post_add</span>
              </div>
              <h4 className="font-bold text-sm text-[#002045]">1. Reporting Lost Items</h4>
              <p className="text-xs text-[#43474e] leading-relaxed">
                Click "+ Post" button. Add title, category, description, and upload photos. Include precise location on campus for faster matching.
              </p>
            </div>

            {/* Guide 2 */}
            <div className="bg-white p-4 rounded-xl border border-slate-200/60 shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-lg bg-[#fed65b]/40 flex items-center justify-center text-[#745c00]">
                <span className="material-symbols-outlined">find_in_page</span>
              </div>
              <h4 className="font-bold text-sm text-[#002045]">2. Searching & Filtering</h4>
              <p className="text-xs text-[#43474e] leading-relaxed">
                Use the search bar on Dashboard or Search page. Filter items by category (Electronics, Bags, Keys) to locate your item easily.
              </p>
            </div>

            {/* Guide 3 */}
            <div className="bg-white p-4 rounded-xl border border-slate-200/60 shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center text-green-700">
                <span className="material-symbols-outlined">forum</span>
              </div>
              <h4 className="font-bold text-sm text-[#002045]">3. Contacting Owners</h4>
              <p className="text-xs text-[#43474e] leading-relaxed">
                Tap "Message Owner" on any item page to initiate an in-app chat. Coordinate safe pickup details directly.
              </p>
            </div>

            {/* Guide 4 */}
            <div className="bg-white p-4 rounded-xl border border-slate-200/60 shadow-sm space-y-2">
              <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700">
                <span className="material-symbols-outlined">shield</span>
              </div>
              <h4 className="font-bold text-sm text-[#002045]">4. Safe Campus Pickup</h4>
              <p className="text-xs text-[#43474e] leading-relaxed">
                Always meet in well-lit public spots on campus (e.g. Student Union or Library Desk) when handing over items.
              </p>
            </div>
          </div>
        </section>

        {/* FAQs Accordion */}
        <section className="space-y-3">
          <h3 className="font-bold text-lg text-[#002045] px-1">Frequently Asked Questions</h3>

          <div className="bg-white rounded-xl border border-slate-200/60 shadow-sm divide-y divide-slate-100 overflow-hidden">
            {filteredFaqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={faq.question} className="transition-colors">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <span className="font-semibold text-sm text-[#0b1c30] pr-2">
                      {faq.question}
                    </span>
                    <span className="material-symbols-outlined text-[#74777f] flex-shrink-0">
                      {isOpen ? 'expand_less' : 'expand_more'}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 text-xs text-[#43474e] leading-relaxed bg-[#f8f9ff] pt-1">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}

            {filteredFaqs.length === 0 && (
              <div className="p-8 text-center text-xs text-[#43474e]">
                No FAQs matching "{searchQuery}". Try another search query.
              </div>
            )}
          </div>
        </section>

        {/* Contact Support Card */}
        <section className="bg-white p-5 rounded-xl border border-slate-200/60 shadow-sm space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#002045] flex items-center justify-center text-white">
              <span className="material-symbols-outlined">support_agent</span>
            </div>
            <div>
              <h4 className="font-bold text-sm text-[#002045]">Still need help?</h4>
              <p className="text-xs text-[#43474e]">Reach out to our campus support team directly.</p>
            </div>
          </div>

          <div className="pt-1 flex flex-col gap-2 text-xs font-semibold text-[#43474e]">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-base text-[#002045]">mail</span>
              <span>Email: support@university.edu</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-base text-[#002045]">location_on</span>
              <span>Comsats University Islamabad (Sahiwal Campus)</span>
            </div>
          </div>
        </section>
      </main>

      {/* Bottom Navigation */}
      <BottomNav currentScreen="profile" onNavigate={onNavigate} asAnchor={true} />
    </div>
  );
};
