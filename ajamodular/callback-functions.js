(function () { 'use strict';
function createCallbackFunctions({CONFIG, document, interactionElementVisible, selectedInteractionIds, interactionUuid, analyticsManager, updateTimerDisplay, crypto}) {
    function hasCallbackQueue(card) {
        const labels = [card, ...card.querySelectorAll('[data-queue-name],[title],[aria-label]')];
        return labels.some(label => [
            label.getAttribute('data-queue-name'), label.getAttribute('title'), label.getAttribute('aria-label'),
            label === card ? label.textContent : ''
        ].some(value => /\bSUPORTE\s+CALLBACK\b/i.test(value || '')));
    }

    function updateCallbackCard(timerData) {
        const selected = timerData.element.matches(CONFIG.PURECLOUD_SELECTORS.SELECTED_INTERACTION_GROUP.join(', '));
        if (!selected || !['call', 'voice'].includes(timerData.interactionType)) {
            timerData.callbackControls?.remove();
            return;
        }
        const selector = CONFIG.PURECLOUD_SELECTORS.CONVERSATION_ROOT;
        const panel = [...document.querySelectorAll(selector)].find(node =>
            !node.closest(CONFIG.PURECLOUD_SELECTORS.INTERACTION_GROUP.join(', ')) && interactionElementVisible(node));
        if (!panel) {
            timerData.callbackControls?.remove();
            return;
        }
        if (!timerData.callbackKey) {
            const ids = selectedInteractionIds(timerData.element);
            timerData.callbackKey = ids.length === 1 ? ids[0] : (interactionUuid(timerData.interactionId) || crypto.randomUUID());
            const saved = analyticsManager.getData().conversations.find(row => row.callbackId === timerData.callbackKey);
            if (saved) timerData.callbackOutcome = saved.callbackOutcome;
        }
        if (!timerData.callbackControls) {
            const controls = document.createElement('div');
            controls.className = 'aja-callback-controls';
            controls.setAttribute('role', 'group');
            controls.setAttribute('aria-label', 'Resultado do retorno');
            controls.addEventListener('pointerdown', event => event.stopPropagation());
            const caption = document.createElement('span');
            caption.className = 'aja-callback-caption';
            caption.textContent = 'Retorno de chamada';
            controls.append(caption);
            for (const [outcome, label] of [['pending', 'Marcar como callback'], ['yes', '✓ Atendeu'], ['no', '✕ Não atendeu']]) {
                const button = document.createElement('button');
                button.type = 'button';
                button.dataset.outcome = outcome;
                button.textContent = label;
                button.addEventListener('click', event => {
                    event.stopPropagation();
                    if (timerData.callbackOutcome === outcome || !timerData.element.isConnected) return;
                    timerData.callbackOutcome = outcome;
                    analyticsManager.logConversation(null, 0, timerData.participantName, timerData.phoneNumber, timerData.interactionUrl, 'HIBERNADO', timerData.interactionType, {id: timerData.callbackKey, outcome});
                    updateTimerDisplay(timerData);
                });
                controls.append(button);
            }
            timerData.callbackControls = controls;
        }
        const controls = timerData.callbackControls;
        if (controls.parentElement !== panel) {
            panel.querySelector(':scope > .aja-callback-controls')?.remove();
            panel.prepend(controls);
        }
        controls.classList.toggle('gcp-tema-escuro', CONFIG.DARK_MODE);
        for (const button of controls.querySelectorAll('button')) {
            const outcome = button.dataset.outcome;
            button.hidden = outcome === 'pending' ? Boolean(timerData.callbackOutcome) : !timerData.callbackOutcome;
            if (outcome !== 'pending') button.setAttribute('aria-pressed', String(timerData.callbackOutcome === outcome));
        }
    }

    return {hasCallbackQueue, updateCallbackCard};
}

const ticket = new URL(document.currentScript.src).searchParams.get('ticket');
window.__AJA_ACCEPT_CALLBACK_UPDATE__?.(ticket, "1.6.138", createCallbackFunctions);
})();