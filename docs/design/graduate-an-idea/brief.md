# Brief: Graduate an Idea

- **Audience:** one person, the only user. Agents add content, can Graduate an Idea over MCP when asked, and can attach their own Hand-off Brief.
- **Main task:** hand a Ready Idea over to where the work continues, and find that place and the Hand-off Brief again later.
- **Questions, ranked:**
  1. Can I let this Idea go, or is something still loose?
  2. What gets handed over, and how do I take it with me?
  3. Where did this Idea go?
- **Pattern of use:** a few times a month, one Idea at a time.
- **Mode:** Extend. The look, navigation and components come from [DESIGN.md](../../../DESIGN.md), [Mature an Idea](../mature-an-idea/record.md) and [Merge Ideas](../merge-ideas/record.md).
- **Main device:** desktop-first. The whole task also works on the phone.
- **Included:** the "Needs you" card, the Ready Idea with its Hand-off Brief, the confirmation, the moment after, and the Graduated Idea.
- **Not included:** Capture, Problems, and changing the link after Graduation.
- **Content:** English UI with the terms of `GLOSSARY.md` and invented Ideas. Among them are one with nothing loose, one with everything loose, an Agent's Hand-off Brief of almost 50,000 characters, a very long link, and an Idea edited after Graduation.
- **Limits:**
  - Issue #478, which shows the Hand-off Brief before Graduation, is implemented first. Apart from that, the domain model, the backend and the MCP tools stay as they are.
  - Graduation is final. Afterwards the link, the stage and the Idea Type can't change, the Idea can't be Shelved or merged, and open Merge Proposals that contain it turn stale.
  - Loose ends are a warning only and never block Graduation. Reading the Hand-off Brief is never a required step.
  - Text from a Hand-off Brief never loads anything from another site.
  - It can be built with the app's own controls, in light and dark mode.
  - It is accessible by keyboard and screen reader.
- **Success**, on desktop and phone:
  - From the card, an Idea is Graduated by pasting a link and confirming, without opening the Idea.
  - Before confirming, a person sees what is loose, what is final and where the link leads.
  - The whole Hand-off Brief can be copied with one press, before and after Graduation.
  - An opened Graduated Idea shows its link and the start of its Hand-off Brief without scrolling.
  - A long Hand-off Brief doesn't push the other parts far down the page.
