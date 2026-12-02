import { TopBar } from '../components/Layout.jsx';

const FAQS = [
  {
    question: 'What is an issue?',
    answer: 'An issue is a community project or need. It keeps the description, owner, due date, and related tasks together.',
  },
  {
    question: 'How do tasks work?',
    answer: 'Tasks are the smaller actions that help move an issue forward. Open an issue to see its tasks and their status or assignment.',
  },
  {
    question: 'Where can I find my tasks?',
    answer: 'Open Me from the navigation to see tasks assigned to your account, along with your issues and profile details.',
  },
  {
    question: 'How do I find issues or members?',
    answer: 'Open Issues or Members and use the search field to narrow the list. If AI search is enabled for this deployment, you can also ask the assistant in everyday language.',
  },
  {
    question: 'Can I speak instead of typing?',
    answer: 'Where you see the microphone button, tap it and speak. Voice input depends on browser support and microphone permission.',
  },
  {
    question: 'How do I update my profile?',
    answer: 'Open Me, then choose Edit profile to update your member details.',
  },
];

export default function Help() {
  return (
    <>
      <TopBar>Help</TopBar>
      <section className="hero enter">
        <h1 className="display">How can we help?</h1>
        <p className="lede">Answers to common questions and ways to get in touch.</p>
      </section>
      <section className="band band-alt" aria-labelledby="h-help-faqs">
        <div className="band-inner narrow stack-md">
          <h2 id="h-help-faqs" className="headline-sm">FAQs.</h2>
          <div className="help-faqs">
            {FAQS.map(({ question, answer }) => (
              <details key={question} className="help-faq">
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <section className="band" aria-labelledby="h-help-contact">
        <div className="band-inner narrow stack-md">
          <h2 id="h-help-contact" className="headline-sm">Contact the developer.</h2>
          <p className="empty">Need a hand or found a problem? Get in touch.</p>
          <div className="help-contact">
            <a className="pill" href="tel:+13137725719">Call (313) 772-5719</a>
            <a className="pill pill-plain" href="mailto:mannyman0105@gmail.com">Email mannyman0105@gmail.com</a>
          </div>
        </div>
      </section>
    </>
  );
}
