const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

function setupPanels(name) {
  document.querySelectorAll(`[data-${name}]`).forEach((group, index) => {
    const selector = `[data-${name}-select]`;
    const buttons = Array.from(group.querySelectorAll(selector));
    const panels = new Map(
      Array.from(group.querySelectorAll(`[data-${name}-panel]`), (panel) => [
        panel.getAttribute(`data-${name}-panel`),
        panel,
      ]),
    );
    const options = buttons.filter((button) =>
      panels.has(button.getAttribute(`data-${name}-select`)),
    );
    if (!options.length) return;

    const tablist = group.querySelector(`[data-${name}-tabs], [role="tablist"]`);
    const useTabs = tablist && options.every((button) => tablist.contains(button));
    if (useTabs) tablist.setAttribute("role", "tablist");
    const workOrientation = useTabs && name === "work" ? window.matchMedia("(min-width: 681px)") : null;
    if (workOrientation) {
      const refreshOrientation = () => tablist.setAttribute("aria-orientation", workOrientation.matches ? "vertical" : "horizontal");
      refreshOrientation();
      workOrientation.addEventListener("change", refreshOrientation);
    }

    let current;
    for (const [position, button] of options.entries()) {
      const panel = panels.get(button.getAttribute(`data-${name}-select`));
      panel.id ||= `${name}-${index + 1}-panel-${position + 1}`;
      button.setAttribute("aria-controls", panel.id);
      if (useTabs) {
        button.id ||= `${name}-${index + 1}-tab-${position + 1}`;
        button.setAttribute("role", "tab");
        panel.setAttribute("role", "tabpanel");
        panel.setAttribute("aria-labelledby", button.id);
      }
    }

    function select(button, animate = false) {
      if (current === button) return;
      current = button;
      const activeKey = button.getAttribute(`data-${name}-select`);
      for (const option of options) {
        const active = current === option;
        option.setAttribute(useTabs ? "aria-selected" : "aria-pressed", String(active));
        if (useTabs) {
          option.removeAttribute("aria-pressed");
          option.tabIndex = active ? 0 : -1;
        }
      }

      for (const [key, panel] of panels) {
        panel.hidden = key !== activeKey;
        if (panel.hidden) {
          panel.querySelectorAll("video, audio").forEach((media) => media.pause());
        }
      }

      const activePanel = panels.get(activeKey);
      if (animate && !motionPreference.matches && activePanel.animate) {
        activePanel.animate(
          [{ opacity: 0.55 }, { opacity: 1 }],
          { duration: 300, easing: "cubic-bezier(0.22,1,0.36,1)" },
        );
      }
    }

    function keySelect(event) {
      const button = event.target.closest(selector);
      const position = options.indexOf(button);
      if (position < 0) return;

      if (!workOrientation?.matches && ["ArrowUp", "ArrowDown"].includes(event.key)) return;
      const keys = {
        ArrowLeft: (position + options.length - 1) % options.length,
        ArrowRight: (position + 1) % options.length,
        ArrowUp: (position + options.length - 1) % options.length,
        ArrowDown: (position + 1) % options.length,
        Home: 0,
        End: options.length - 1,
      };
      const next = keys[event.key];
      if (typeof next !== "number") return;
      event.preventDefault();
      options[next].focus();
      select(options[next], true);
    }

    options.forEach((button) => {
      button.disabled = false;
      button.addEventListener("click", () => select(button, true));
    });
    if (useTabs) tablist.addEventListener("keydown", keySelect);

    const initial = options.find((button) => button.getAttribute("aria-selected") === "true"
      || button.getAttribute("aria-pressed") === "true")
      ?? options.find((button) => !panels.get(button.getAttribute(`data-${name}-select`)).hidden);
    select(initial ?? options[0]);
    group.dataset.enhanced = "true";
  });
}

for (const name of ["fairflow", "kroute", "research", "work", "focus"]) setupPanels(name);
