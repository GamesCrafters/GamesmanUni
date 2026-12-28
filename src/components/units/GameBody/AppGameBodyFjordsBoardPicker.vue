<template>
    <div v-if="show" id="app-game-body-fjords-board-picker">
        <div class="picker-row">
            <label for="fjords-board-input">Board</label>
            <input
                id="fjords-board-input"
                type="text"
                inputmode="numeric"
                v-model.number="boardInput"
                @keyup.enter="playBoard"
            />
            <span class="picker-muted">of {{ N_BOARDS }}</span>
            <button class="picker-play" @click="playBoard">Play board</button>
            <button @click="playRandom" title="Start a new random board">⚅ Random</button>
        </div>
        <div v-if="errorMsg" class="picker-error">{{ errorMsg }}</div>
    </div>
</template>

<script lang="ts" setup>
    import { computed, ref, watch } from "vue";
    import { actionTypes, useStore } from "../../../scripts/plugins/store";
    import * as GCTAPI from "../../../scripts/apis/gamesCrafters";

    // Must match n_boards for the Fjords "random" variant in UWAPI.
    const N_BOARDS = 50;

    const store = useStore();
    const gameId = computed(() => store.getters.currentGameId);
    const variantId = computed(() => store.getters.currentVariantId);
    const show = computed(() => gameId.value === "fjords" && variantId.value === "random");

    // Random positions look like "<board>:<position>"; board N is built from seed "randomN".
    const currentBoard = computed(() => {
        const [board, rest] = (store.getters.currentPosition || "").split(":");
        return rest !== undefined ? Number(board) : NaN;
    });

    const boardInput = ref<number | string>("");
    const errorMsg = ref("");
    watch(currentBoard, (board) => { if (!isNaN(board)) boardInput.value = board; }, { immediate: true });
    watch(boardInput, () => { errorMsg.value = ""; });

    const playBoard = async () => {
        const board = Number(boardInput.value);
        if (!Number.isInteger(board) || board < 1 || board > N_BOARDS) {
            errorMsg.value = `Enter a board from 1 to ${N_BOARDS}.`;
            return;
        }
        // "<board>:start" makes UWAPI return that board's start position.
        const data = await GCTAPI.loadPosition(`${store.getters.gameAPI}fjords/random/positions/?p=${board}:start`);
        if (!data) {
            errorMsg.value = `Couldn't load board ${board}. Check that random${board} is solved.`;
            return;
        }
        await store.dispatch(actionTypes.initiateMatch, { gameId: "fjords", variantId: "random", startPosition: data.position });
    };

    // No start position: UWAPI picks a new random board.
    const playRandom = async () => {
        errorMsg.value = "";
        await store.dispatch(actionTypes.initiateMatch, { gameId: "fjords", variantId: "random" });
    };
</script>

<style lang="scss" scoped>
    #app-game-body-fjords-board-picker {
        margin: 8px 0 4px;
    }

    .picker-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        border: 1px solid var(--gu-border);
        border-radius: 8px;
        background: var(--gu-surface);
        font-size: 13px;
        color: var(--gu-text-body);

        > input {
            width: 64px;
            padding: 4px 6px;
            border: 1px solid var(--gu-border);
            border-radius: 6px;
            font-size: 13px;
            background: var(--gu-surface);
            color: var(--gu-text-body);
        }

        > button {
            border-radius: 6px;
            border: 1px solid var(--gu-border);
            padding: 5px 12px;
            font-size: 13px;
            cursor: pointer;
            background: var(--gu-surface);
            color: var(--gu-text-body);
            white-space: nowrap;
            transition: border-color 0.15s, color 0.15s;

            &:hover {
                border-color: var(--gu-brand);
                color: var(--gu-brand);
            }
        }

        > .picker-play {
            margin-left: auto;
            // Same filled blue as the Restart button.
            background: var(--gu-brand);
            color: var(--gu-bg);
            border-color: var(--gu-brand);
            font-weight: 500;

            &:hover {
                color: var(--gu-bg);
                opacity: 0.85;
            }
        }
    }

    .picker-muted {
        color: var(--gu-text-muted);
    }

    .picker-error {
        margin-top: 4px;
        font-size: 12px;
        color: #c0392b;
    }
</style>
