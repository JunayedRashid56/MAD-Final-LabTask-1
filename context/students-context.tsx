// context/students-context.tsx

import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useReducer, useState } from "react";
import { STUDENTS } from "../data/students";
import { StudentsAction, StudentsState, studentsReducer } from "./students-reducer";

// ── Context shape ────────────────────────────────────────
// Any component that consumes this context receives both
// the current list AND the dispatch function to update it.
interface StudentsContextValue {
    students: StudentsState;
    dispatch: React.Dispatch<StudentsAction>;
    isLoading: boolean; // true while loading from AsyncStorage
}

const STORAGE_KEY = "@student_directory";

// createContext requires a default value.
// We use null and guard against it in the custom hook below.
const StudentsContext = createContext<StudentsContextValue | null>(null);

// ── Provider component ───────────────────────────────────
// Wraps the app and supplies state to all children.
interface StudentsProviderProps {
    children: React.ReactNode;
}

export function StudentsProvider({ children }: StudentsProviderProps) {
    // useReducer wires the reducer function to the initial state.
    // dispatch is a stable function — safe to pass without useCallback.
    const [students, dispatch] = useReducer(studentsReducer, STUDENTS);
    const [isLoading, setIsLoading] = useState(true);

    // ── LOAD: read saved data from disk on mount ──────────
    useEffect(() => {
        AsyncStorage.getItem(STORAGE_KEY)
            .then((raw) => {
                if (raw) {
                    const saved = JSON.parse(raw) as StudentsState;
                    dispatch({ type: "LOAD", payload: saved });
                }
            })
            .catch((err) => console.error("AsyncStorage load error:", err))
            .finally(() => setIsLoading(false));
    }, []); // [] — run once on mount only

    // ── SAVE: write to disk whenever students changes ─────
    useEffect(() => {
        // Skip saving during the initial load phase
        if (isLoading) return;
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(students)).catch((err) => console.error("AsyncStorage save error:", err));
    }, [students, isLoading]); // re-run when students or isLoading changes

    return <StudentsContext.Provider value={{ students, dispatch, isLoading }}>{children}</StudentsContext.Provider>;
}

// ── Custom hook ──────────────────────────────────────────
// Wraps useContext with a guard: throws a helpful error if
// a component tries to use this hook outside the Provider.
export function useStudents(): StudentsContextValue {
    const ctx = useContext(StudentsContext);
    if (!ctx) {
        throw new Error("useStudents must be used inside a StudentsProvider");
    }
    return ctx;
}
