import { lazy, Suspense, useEffect, useReducer, useState } from 'react';
import { appReducer, initialState } from './appState';
import { useOpenBook } from './useOpenBook';
import { LibraryView } from '../library/LibraryView';
import { LoadingState } from '../reader/LoadingState';
import { ErrorState } from '../reader/ErrorState';
import { loadCurrentBook, type StoredBook } from '../persistence/bookStore';
import { loadReadingState } from '../persistence/readingState';
import { loadReaderView, prewarmReader } from './readerModules';

const ReaderView = lazy(() => loadReaderView().then((m) => ({ default: m.ReaderView })));

export function App() {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const book = 'book' in state ? state.book : undefined;
  const { openFile, openStored } = useOpenBook(dispatch, book);
  const [stored, setStored] = useState<StoredBook | null>(null);

  // Recarrega o card do livro salvo sempre que a view muda: ao voltar da leitura
  // para a biblioteca o IndexedDB ja tem o ultimo livro persistido.
  useEffect(() => { void loadCurrentBook().then(setStored); }, [state.status]);

  useEffect(() => prewarmReader(), []);

  if (state.status === 'library') {
    const continueInfo = book
      ? { name: book.name, page: loadReadingState(book)?.page ?? 1, pageCount: book.loaded.pageCount, onContinue: () => dispatch({ type: 'resume' }) }
      : stored?.blob
        ? { name: stored.name, page: loadReadingState(stored)?.page ?? 1, pageCount: stored.pageCount, onContinue: () => { void openStored(); } }
        : undefined;
    return <LibraryView onFile={(f) => { void openFile(f); }} continueInfo={continueInfo} />;
  }
  if (state.status === 'loading') return <LoadingState name={state.name} progress={state.progress} />;
  if (state.status === 'error') {
    return (
      <ErrorState
        message={state.message}
        onBack={() => dispatch({ type: 'dismiss-error' })}
        onPickFile={(f) => { void openFile(f); }}
      />
    );
  }
  return (
    <Suspense fallback={<LoadingState name={state.book.name} progress={1} />}>
      <ReaderView book={state.book} onBack={(position) => dispatch({ type: 'back-to-library', ...position })} />
    </Suspense>
  );
}
