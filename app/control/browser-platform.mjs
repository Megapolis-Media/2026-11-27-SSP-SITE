// PptxGenJS dynamically imports Node-only modules for filesystem / remote-image paths.
// The browser export uses an ArrayBuffer and no remote images; keep those paths unavailable.
export default {};
