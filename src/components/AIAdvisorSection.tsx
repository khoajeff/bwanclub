import React, { useState, useRef, useEffect } from 'react';
import { Send, UserCheck, CheckCircle2, Users, Clock } from 'lucide-react';
import { motion } from 'motion/react';
import { AppLanguage } from './Navbar';

interface DirectMemberContact {
  id: string;
  name: string;
  role: string;
  roleEn: string;
  division: string;
  divisionEn: string;
  elementBadge: string;
  statusText: string;
  statusTextEn: string;
  welcomeNote: string;
  welcomeNoteEn: string;
  autoAckTemplate: (
    senderName: string,
    userMessage: string,
    lang: AppLanguage
  ) => string;
}

interface DirectThreadMessage {
  id: string;
  from: 'visitor' | 'member';
  senderName: string;
  text: string;
  textEn?: string;
  timestamp: string;
  timestampEn?: string;
}

const CLUB_MEMBER_CONTACTS: DirectMemberContact[] = [
  {
    id: 'tran-minh-tri',
    name: 'Trần Minh Trí',
    role: 'Đồng Chủ Nhiệm Gen 6 · Trưởng Ban Đối Ngoại',
    roleEn: 'Gen 6 Co-President · Head of External Relations',
    division: 'Ban Chủ Nhiệm & Đối Ngoại',
    divisionEn: 'Executive Board & External Relations',
    elementBadge: 'Au · 79',
    statusText: 'Nhắn trực tiếp tới BQL · Phản hồi trong 24h',
    statusTextEn: 'Direct to Executive Board · Reply within 24h',
    welcomeNote:
      'Chào bạn! Mình là Trần Minh Trí — Đồng Chủ Nhiệm BWAN CLUB Gen 6. Bạn cần trao đổi về hợp tác CLB, sự kiện BWAN CAMP 2027 hay hoạt động chung của CLB thì nhắn trực tiếp cho mình tại đây nhé!',
    welcomeNoteEn:
      'Hello! I am Trần Minh Trí — Co-President of BWAN CLUB Gen 6. Feel free to message me directly here about club partnerships, BWAN CAMP 2027, or general club activities!',
    autoAckTemplate: (senderName, userMessage, lang) =>
      lang === 'en'
        ? `Hi ${senderName}! I (Trần Minh Trí — Gen 6 Co-President) received your message: "${userMessage}". I have logged it in the BWAN CLUB executive inbox and will reply within 24 hours!`
        : `Chào ${senderName}! Mình (Trần Minh Trí — Đồng Chủ Nhiệm Gen 6) đã nhận được tin nhắn của bạn: "${userMessage}". Mình đã ghi nhận vào hộp thư điều hành BWAN CLUB và sẽ phản hồi chi tiết cho bạn trong vòng 24h nhé!`,
  },
  {
    id: 'nguyen-minh-anh',
    name: 'Nguyễn Minh Anh',
    role: 'Đồng Chủ Nhiệm Gen 6 · Tiểu Ban Truyền Thông',
    roleEn: 'Gen 6 Co-President · Communications Sub-unit',
    division: 'Ban Chủ Nhiệm & Truyền Thông',
    divisionEn: 'Executive Board & Communications',
    elementBadge: 'Ne · 10',
    statusText: 'Nhắn trực tiếp tới BQL · Phản hồi trong 24h',
    statusTextEn: 'Direct to Executive Board · Reply within 24h',
    welcomeNote:
      'Xin chào! Mình là Nguyễn Minh Anh — Đồng Chủ Nhiệm BWAN CLUB Gen 6. Nếu bạn có câu hỏi về chiến dịch truyền thông, PROJECT “Bạn là nguyên tố nào?” hay nội dung fanpage CLB, hãy nhắn cho mình nhé!',
    welcomeNoteEn:
      'Hi there! I am Nguyễn Minh Anh — Co-President of BWAN CLUB Gen 6. If you have questions about our media campaigns, PROJECT “Which Element Are You?”, or club communications, send me a message!',
    autoAckTemplate: (senderName, userMessage, lang) =>
      lang === 'en'
        ? `Thank you for messaging me, ${senderName}! I (Nguyễn Minh Anh) received "${userMessage}" and will follow up with the BWAN CLUB Communications team within 24 hours.`
        : `Cảm ơn ${senderName} đã nhắn cho mình! Mình (Nguyễn Minh Anh) đã nhận được nội dung "${userMessage}" và sẽ cùng Tiểu ban Truyền thông BWAN CLUB phản hồi bạn trong vòng 24h.`,
  },
  {
    id: 'mai-tran-anh-khoa',
    name: 'Mai Trần Anh Khoa',
    role: 'Trưởng Ban Kỹ Thuật Gen 6',
    roleEn: 'Head of Technical Division Gen 6',
    division: 'Ban Kỹ Thuật (Truyền thông, Media, Design)',
    divisionEn: 'Technical Division (PR, Media, Design)',
    elementBadge: 'Si · 14',
    statusText: 'Nhắn trực tiếp tới BQL · Phản hồi trong 24h',
    statusTextEn: 'Direct to Executive Board · Reply within 24h',
    welcomeNote:
      'Chào bạn! Mình là Mai Trần Anh Khoa — Trưởng Ban Kỹ Thuật BWAN CLUB Gen 6. Bạn muốn góp ý về trải nghiệm các dự án trực tuyến, kỹ thuật, Media hay Design của CLB thì nhắn trực tiếp cho mình nha!',
    welcomeNoteEn:
      'Hello! I am Mai Trần Anh Khoa — Head of Technical Division at BWAN CLUB Gen 6. Message me directly if you have feedback on our interactive web projects, 3D Molecular Studio, Media, or Design!',
    autoAckTemplate: (senderName, userMessage, lang) =>
      lang === 'en'
        ? `Hi ${senderName}! I (Mai Trần Anh Khoa — Technical Division) received your message "${userMessage}". Thank you for connecting with the BWAN CLUB Technical team — we will reply within 24 hours!`
        : `Chào ${senderName}! Mình (Mai Trần Anh Khoa — Ban Kỹ Thuật) đã nhận được tin nhắn "${userMessage}" của bạn. Cảm ơn bạn đã kết nối với Ban Kỹ Thuật BWAN CLUB — mình sẽ phản hồi trong vòng 24h nhé!`,
  },
  {
    id: 'thai-viet-duc-phan-nhat-nam',
    name: 'Thái Việt Đức & Phan Nhật Nam',
    role: 'Điều Phối Ban Nội Dung Gen 6',
    roleEn: 'Coordinators of Content & Lab Division Gen 6',
    division: 'Ban Nội Dung & Học Thuật Hóa học',
    divisionEn: 'Content & Experimental Chemistry Division',
    elementBadge: 'Pt · 78',
    statusText: 'Nhắn trực tiếp tới BQL · Phản hồi trong 24h',
    statusTextEn: 'Direct to Executive Board · Reply within 24h',
    welcomeNote:
      'Chào bạn! Tụi mình là Thái Việt Đức & Phan Nhật Nam phụ trách Ban Nội Dung BWAN CLUB Gen 6. Bạn muốn trao đổi về thí nghiệm Lab Tour I–III, cơ chế phản ứng Hóa học hay chuyên đề “LEARN NOT STUDY” thì nhắn ngay nhé!',
    welcomeNoteEn:
      'Hello! We are Thái Việt Đức & Phan Nhật Nam from the BWAN CLUB Gen 6 Content Division. Message us anytime about Lab Tours I–III, chemical reaction mechanisms, or “LEARN NOT STUDY” topics!',
    autoAckTemplate: (senderName, userMessage, lang) =>
      lang === 'en'
        ? `Hi ${senderName}! The Content Division (Thái Việt Đức & Phan Nhật Nam) received your question: "${userMessage}". We will review it with our Le Quy Don lab protocols and reply within 24 hours!`
        : `Chào ${senderName}! Ban Nội Dung (Thái Việt Đức & Phan Nhật Nam) đã nhận được câu hỏi của bạn: "${userMessage}". Tụi mình sẽ đối chiếu quy trình phòng Lab THPT Chuyên Lê Quý Đôn và phản hồi bạn trong vòng 24h!`,
  },
  {
    id: 'nguyen-thy-anh-thu',
    name: 'Dương Phạm Nguyên Thy & Nguyễn Anh Thư',
    role: 'Điều Phối Ban Hậu Cần (Nhân Sự & Tài Chính)',
    roleEn: 'Coordinators of Logistics (HR & Finance)',
    division: 'Ban Hậu Cần',
    divisionEn: 'Logistics Division',
    elementBadge: 'Fe · 26',
    statusText: 'Nhắn trực tiếp tới BQL · Phản hồi trong 24h',
    statusTextEn: 'Direct to Executive Board · Reply within 24h',
    welcomeNote:
      'Xin chào! Tụi mình là Nguyên Thy (Tiểu ban Nhân sự) và Anh Thư (Tiểu ban Tài chính) thuộc Ban Hậu Cần BWAN CLUB Gen 6. Bạn cần hỗ trợ về đơn hàng Preorder Valentine, Quỹ Học Thuật hay công tác hậu cần sự kiện thì nhắn tụi mình nhé!',
    welcomeNoteEn:
      'Hello! We are Nguyên Thy (HR Sub-unit) and Anh Thư (Finance Sub-unit) from the BWAN CLUB Gen 6 Logistics Division. Reach out if you need help with Valentine Preorders, the Academic Fund, or event logistics!',
    autoAckTemplate: (senderName, userMessage, lang) =>
      lang === 'en'
        ? `Hi ${senderName}! The Logistics Division (Nguyên Thy & Anh Thư) has recorded your message "${userMessage}" in the BWAN CLUB Gen 6 HR & Finance log and will reply within 24 hours!`
        : `Chào ${senderName}! Ban Hậu Cần (Nguyên Thy & Anh Thư) đã ghi nhận tin nhắn "${userMessage}" của bạn vào sổ theo dõi Nhân sự – Tài chính BWAN CLUB Gen 6 và sẽ phản hồi trong vòng 24h!`,
  },
];

interface AIAdvisorSectionProps {
  lang: AppLanguage;
}

export const AIAdvisorSection: React.FC<AIAdvisorSectionProps> = ({ lang }) => {
  const isEn = lang === 'en';
  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    CLUB_MEMBER_CONTACTS[0].id
  );
  const [visitorName, setVisitorName] = useState('');
  const [directInput, setDirectInput] = useState('');
  const [directError, setDirectError] = useState<string | null>(null);
  const [directSuccessBanner, setDirectSuccessBanner] = useState<string | null>(
    null
  );
  const [memberThreads, setMemberThreads] = useState<
    Record<string, DirectThreadMessage[]>
  >(() => {
    const initial: Record<string, DirectThreadMessage[]> = {};
    for (const member of CLUB_MEMBER_CONTACTS) {
      initial[member.id] = [
        {
          id: `init-${member.id}`,
          from: 'member',
          senderName: member.name,
          text: member.welcomeNote,
          textEn: member.welcomeNoteEn,
          timestamp: 'Ban Quản Lý · BWAN Gen 6',
          timestampEn: 'Executive Board · BWAN Gen 6',
        },
      ];
    }
    return initial;
  });
  const directThreadRef = useRef<HTMLDivElement>(null);

  const activeMember =
    CLUB_MEMBER_CONTACTS.find((m) => m.id === selectedMemberId) ||
    CLUB_MEMBER_CONTACTS[0];
  const currentDirectMessages = memberThreads[activeMember.id] || [];

  useEffect(() => {
    if (currentDirectMessages.length > 1 && directThreadRef.current) {
      directThreadRef.current.scrollTo({
        top: directThreadRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [currentDirectMessages.length, selectedMemberId]);

  const handleDirectMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanText = directInput.trim();
    const cleanSender =
      visitorName.trim() ||
      (isEn ? 'Chemistry Enthusiast' : 'Bạn đọc yêu Hóa học');

    if (!cleanText) {
      setDirectError(
        isEn
          ? `Please enter a message to send directly to ${activeMember.name}.`
          : `Vui lòng nhập lời nhắn để gửi trực tiếp cho ${activeMember.name}.`
      );
      return;
    }

    setDirectError(null);
    const nowTime = new Date().toLocaleTimeString(isEn ? 'en-US' : 'vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const visitorMsg: DirectThreadMessage = {
      id: `vis-${Date.now()}`,
      from: 'visitor',
      senderName: cleanSender,
      text: cleanText,
      timestamp: isEn ? `Just now (${nowTime})` : `Vừa xong (${nowTime})`,
    };

    const memberReplyMsg: DirectThreadMessage = {
      id: `mem-${Date.now() + 1}`,
      from: 'member',
      senderName: activeMember.name,
      text: activeMember.autoAckTemplate(cleanSender, cleanText, 'vi'),
      textEn: activeMember.autoAckTemplate(cleanSender, cleanText, 'en'),
      timestamp: `Đã ghi nhận (${nowTime})`,
      timestampEn: `Logged (${nowTime})`,
    };

    setMemberThreads((prev) => ({
      ...prev,
      [activeMember.id]: [
        ...(prev[activeMember.id] || []),
        visitorMsg,
        memberReplyMsg,
      ],
    }));

    setDirectInput('');
    setDirectSuccessBanner(
      isEn
        ? `Direct message sent to ${activeMember.name} (${activeMember.divisionEn}).`
        : `Đã chuyển tin nhắn trực tiếp tới ${activeMember.name} (${activeMember.division}).`
    );
  };

  return (
    <section
      id="tro-ly-clb"
      className="py-10 sm:py-12 px-4 sm:px-6 lg:px-8 bg-transparent transition-colors duration-300"
    >
      <div className="max-w-3xl mx-auto">
        {/* Centered Section Header */}
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-mono font-bold text-[#6C63FF] dark:text-[#A39DFF] uppercase tracking-wider">
            {isEn
              ? 'DIRECT EXECUTIVE BOARD MESSAGING'
              : 'KẾT NỐI TRỰC TIẾP BAN QUẢN LÝ CLB'}
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-[#1F1F2E] dark:text-white tracking-tight text-balance">
            {isEn ? 'Message ' : 'Nhắn Trực Tiếp Với '}
            <span className="google-one-chem-gradient-text">
              {isEn ? 'BWAN CLUB Members' : 'Thành Viên CLB'}
            </span>
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#4A4A68] dark:text-[#CBD5E1] leading-relaxed">
            {isEn
              ? 'Need to discuss club collaborations, Lab Tours, or event logistics? Send a direct note to our Gen 6 Executive Board — or open the BWAN Assistant button at the bottom right anytime for instant Q&A.'
              : 'Cần trao đổi về hợp tác CLB, Lab Tour hay hậu cần sự kiện? Gửi tin nhắn trực tiếp tới Ban Quản Lý Gen 6 — hoặc mở nút Trợ Lý BWAN ở góc phải dưới để tra cứu nhanh 24/7.'}
          </p>
        </div>

        {/* Centered Single-Column Direct Messaging Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          data-testid="direct-member-chat-panel"
          className="mt-7 bg-white/95 dark:bg-[#16142E]/95 backdrop-blur-md rounded-[30px] border border-[#E5E2DC] dark:border-[#6C63FF]/35 overflow-hidden shadow-sm flex flex-col justify-between"
        >
          {/* Header — Direct Board Member Connection */}
          <div className="px-5 sm:px-6 py-4 bg-white dark:bg-[#121026] border-b border-[#E5E2DC] dark:border-[#6C63FF]/25 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1F0FF] dark:bg-[#6C63FF]/25 text-[#6C63FF] dark:text-[#A39DFF] shrink-0">
                  <Users className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#1F1F2E] dark:text-white">
                    {isEn
                      ? 'Direct Club Member Chat'
                      : 'Nhắn Trực Tiếp Với Thành Viên CLB'}
                  </h3>
                  <p className="text-xs text-[#5F6368] dark:text-[#94A3B8]">
                    {isEn
                      ? 'Connect directly with BWAN CLUB Gen 6 Board Members'
                      : 'Kết nối trực tiếp với Ban Quản Lý BWAN CLUB Gen 6'}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F1F0FF] dark:bg-[#6C63FF]/20 text-[#5B52EC] dark:text-[#C4B5FD] border border-[#DCD9F2] dark:border-[#6C63FF]/30 font-mono text-[11px] font-bold shrink-0">
                <Clock className="w-3 h-3" />
                <span>{isEn ? 'Reply within 24h' : 'Phản hồi trong 24h'}</span>
              </span>
            </div>

            {/* Member Selector */}
            <div>
              <label
                htmlFor="direct-member-select"
                className="block text-[11px] font-mono font-semibold text-[#5F6368] dark:text-[#94A3B8] mb-1.5"
              >
                {isEn
                  ? 'Select a BWAN CLUB member to message directly:'
                  : 'Chọn thành viên BWAN CLUB bạn muốn nhắn trực tiếp:'}
              </label>
              <select
                id="direct-member-select"
                data-testid="direct-member-select"
                value={selectedMemberId}
                onChange={(e) => {
                  setSelectedMemberId(e.target.value);
                  setDirectSuccessBanner(null);
                  setDirectError(null);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FA] dark:bg-[#0D0C1D] border border-[#DBD8D0] dark:border-[#6C63FF]/35 text-xs sm:text-sm font-semibold text-[#1F1F2E] dark:text-white focus:outline-none focus:border-[#6C63FF]"
              >
                {CLUB_MEMBER_CONTACTS.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} — {isEn ? member.roleEn : member.role} (
                    {member.elementBadge})
                  </option>
                ))}
              </select>
            </div>

            {/* Active Member Mini Card */}
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#F4F2EE] dark:bg-[#1E1B3D] border border-[#E5E2DC] dark:border-[#6C63FF]/20">
              <div className="flex items-center gap-2.5 min-w-0">
                <UserCheck className="w-4 h-4 text-[#6C63FF] dark:text-[#A39DFF] shrink-0" />
                <div className="truncate">
                  <span className="text-xs font-bold text-[#1F1F2E] dark:text-white block truncate">
                    {activeMember.name}
                  </span>
                  <span className="text-[11px] text-[#5F6368] dark:text-[#94A3B8] block truncate">
                    {isEn
                      ? activeMember.statusTextEn
                      : activeMember.statusText}
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-md bg-[#6C63FF]/15 dark:bg-[#6C63FF]/30 text-[#6C63FF] dark:text-[#A39DFF] font-mono text-[10px] font-bold shrink-0">
                {activeMember.elementBadge}
              </span>
            </div>
          </div>

          {/* Direct Member Conversation Thread */}
          <div
            ref={directThreadRef}
            data-testid="direct-member-thread"
            className="p-5 space-y-3.5 max-h-[260px] min-h-[190px] overflow-y-auto flex-1"
          >
            {currentDirectMessages.map((dm) => (
              <div
                key={dm.id}
                className={`flex flex-col ${
                  dm.from === 'visitor' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-xl rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                    dm.from === 'visitor'
                      ? 'bg-[#6C63FF] text-white font-medium shadow-xs'
                      : 'bg-[#F4F2EE] dark:bg-[#1E1B3D] text-[#1F1F2E] dark:text-white border border-[#E5E2DC] dark:border-[#6C63FF]/25'
                  }`}
                >
                  {isEn && dm.textEn ? dm.textEn : dm.text}
                </div>
                <span className="mt-1 text-[10px] font-mono text-[#5F6368] dark:text-[#94A3B8]">
                  {dm.senderName} ·{' '}
                  {isEn && dm.timestampEn ? dm.timestampEn : dm.timestamp}
                </span>
              </div>
            ))}
          </div>

          {/* Direct Member Input Form */}
          <form
            onSubmit={handleDirectMemberSubmit}
            className="p-5 bg-white dark:bg-[#121026] border-t border-[#E5E2DC] dark:border-[#6C63FF]/25 space-y-2.5"
          >
            {directSuccessBanner && (
              <div
                role="status"
                className="flex items-center gap-2 text-xs text-[#0D9488] dark:text-[#34D399] bg-[#F0FDFA] dark:bg-[#064E3B]/40 border border-[#99F6E4] dark:border-[#34D399]/30 px-3 py-2 rounded-xl font-semibold"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{directSuccessBanner}</span>
              </div>
            )}

            {directError && (
              <p
                role="alert"
                className="text-xs text-[#DC2626] dark:text-[#F87171] font-semibold"
              >
                {directError}
              </p>
            )}

            <div>
              <label htmlFor="visitor-direct-name" className="sr-only">
                {isEn ? 'Your name or class' : 'Tên hoặc lớp của bạn'}
              </label>
              <input
                id="visitor-direct-name"
                type="text"
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                placeholder={
                  isEn
                    ? 'Your Name / Class (e.g., Minh Khoa - 10A2)...'
                    : 'Tên / Lớp của bạn (VD: Minh Khoa - 10A2)...'
                }
                className="w-full px-3.5 py-2.5 rounded-full bg-[#F8F9FA] dark:bg-[#0D0C1D] border border-[#DBD8D0] dark:border-[#6C63FF]/35 text-xs sm:text-sm text-[#1F1F2E] dark:text-white placeholder-[#9CA3AF] focus:outline-none focus:border-[#6C63FF]"
              />
            </div>

            <div className="flex items-center gap-3">
              <label htmlFor="direct-member-input" className="sr-only">
                {isEn
                  ? 'Direct message content for club member'
                  : 'Nội dung nhắn trực tiếp cho thành viên CLB'}
              </label>
              <input
                id="direct-member-input"
                data-testid="direct-member-input"
                type="text"
                value={directInput}
                onChange={(e) => setDirectInput(e.target.value)}
                placeholder={
                  isEn
                    ? `Message ${activeMember.name} directly...`
                    : `Nhắn trực tiếp cho ${activeMember.name}...`
                }
                className="flex-1 min-w-0 px-4 py-3 rounded-full bg-[#F8F9FA] dark:bg-[#0D0C1D] border border-[#DBD8D0] dark:border-[#6C63FF]/35 text-sm text-[#1F1F2E] dark:text-white placeholder-[#9CA3AF] focus:outline-none focus:border-[#6C63FF]"
              />
              <motion.button
                type="submit"
                data-testid="direct-member-send-btn"
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.96 }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full google-one-chem-btn text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{isEn ? 'Send' : 'Gửi tin nhắn'}</span>
                <Send className="w-4 h-4" />
              </motion.button>
            </div>
          </form>
        </motion.div>
      </div>
    </section>
  );
};
