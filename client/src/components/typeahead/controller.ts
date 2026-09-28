import type {
    TypeaheadDatasetSearchResults,
    TypeaheadDatasets,
    TypeaheadEngine,
    TypeaheadSearchResults,
} from "@/components/typeahead/engine";

/* eslint-disable-next-line @typescript-eslint/no-explicit-any --
 * `any` is used here to express any function, and is only used in the `RecursivePartial` type definition.
 **/
type ObjectNotFunction<T> = T extends object ? (T extends (...args: any[]) => any ? never : T) : never;

type RecursivePartial<T> = {
    [P in keyof T]?: T[P] extends (infer U)[]
        ? RecursivePartial<U>[]
        : T[P] extends ObjectNotFunction<T[P]>
          ? RecursivePartial<T[P]>
          : T[P];
};

export interface TypeaheadControllerUniqueIdentifierOption {
    idName: string;
    className: string;
}

export type TypeaheadControllerPropsUniqueIdentifierOption = Partial<TypeaheadControllerUniqueIdentifierOption>;

export interface TypeaheadControllerNonUniqueIdentifierOption {
    className: string;
}

export type TypeaheadControllerPropsNonUniqueIdentifierOption = Partial<TypeaheadControllerNonUniqueIdentifierOption>;

export interface TypeaheadControllerIdentifierOptions {
    input: TypeaheadControllerUniqueIdentifierOption;
    menu: TypeaheadControllerUniqueIdentifierOption;
}

export type EventHandler = (event: Event) => void;

export interface TypeaheadControllerOptions<E extends TypeaheadEngine> {
    engine: E;
    identifiers: TypeaheadControllerIdentifierOptions;
    minLength: number;
    onInputElementEnter: EventHandler;
    placeholder: string;
}

export interface TypeaheadControllerState {
    datasets: TypeaheadDatasets;
    open: boolean;
    searchResults: TypeaheadSearchResults | null;
    setCloseTypeaheadOnClickOutsideInput: boolean;
    query: string;
}

export type TypeaheadControllerProps<E extends TypeaheadEngine> = RecursivePartial<
    Omit<TypeaheadControllerOptions<E>, "engine">
> &
    Pick<TypeaheadControllerOptions<E>, "engine"> &
    Pick<TypeaheadControllerState, "datasets">;

/* eslint-disable @typescript-eslint/no-empty-function */
function eventHandlerNoOp(_event: Event): void {}

export class TypeaheadController<E extends TypeaheadEngine> {
    readonly options: TypeaheadControllerOptions<E>;
    state: TypeaheadControllerState;
    private closeTypeaheadOnClickOutsideInputListener: EventHandler | null = null;

    constructor(props: TypeaheadControllerProps<E>) {
        this.options = {
            engine: props.engine,
            identifiers: {
                input: {
                    ...{ idName: "typeaheadInputId", className: "typeahead-input" },
                    ...props.identifiers?.input,
                },
                menu: { ...{ idName: "typeaheadMenuId", className: "typeahead-menu" }, ...props.identifiers?.menu },
            },
            minLength: props.minLength || 1,
            onInputElementEnter: props.onInputElementEnter || eventHandlerNoOp,
            placeholder: props.placeholder || "Search",
        };

        this.state = {
            datasets: props.datasets,
            open: false,
            searchResults: null,
            setCloseTypeaheadOnClickOutsideInput: false,
            query: "",
        };
        this.addCloseTypeaheadOnClickOutsideInputListener();
    }

    openMenu(): void {
        this.state.open = true;
    }

    closeMenu(): void {
        this.state.open = false;
    }

    addCloseTypeaheadOnClickOutsideInputListener() {
        if (!this.state.setCloseTypeaheadOnClickOutsideInput) {
            this.closeTypeaheadOnClickOutsideInputListener = (event: Event) => {
                const eventTarget: HTMLElement = event.target as HTMLElement;
                if (eventTarget.id !== this.options.identifiers.input.idName) {
                    this.closeMenu();
                }
            };
            document.addEventListener("click", this.closeTypeaheadOnClickOutsideInputListener);
            this.state.setCloseTypeaheadOnClickOutsideInput = true;
            console.debug("Added event handler to close menu after click outside of typeahead component");
        }
    }

    /* Remove the document-level click listener added by {@link addCloseTypeaheadOnClickOutsideInputListener}.
     *
     * Must be called when the owning component unmounts, otherwise every remount of a component
     * that constructs a new `TypeaheadController` leaks another `document` click listener.
     */
    removeCloseTypeaheadOnClickOutsideInputListener(): void {
        if (this.closeTypeaheadOnClickOutsideInputListener !== null) {
            document.removeEventListener("click", this.closeTypeaheadOnClickOutsideInputListener);
            this.closeTypeaheadOnClickOutsideInputListener = null;
            this.state.setCloseTypeaheadOnClickOutsideInput = false;
        }
    }

    search(): void {
        this.state.searchResults = Object.fromEntries(
            Object.entries(this.state.datasets).map(([datasetName, datasetInjector]) => {
                return [datasetName, this.options.engine.search(datasetInjector, this.state.query)];
            })
        );
    }

    queryIsEmpty() {
        return this.state.query === "";
    }

    shouldShowMenu() {
        return (
            this.state.open &&
            this.state.query.length >= this.options.minLength &&
            this.state.searchResults &&
            Object.values(this.state.searchResults).filter(
                (datasetSearchResult) => datasetSearchResult.resultSet.length > 0
            ).length > 0
        );
    }

    shouldShowMenuHeader(datasetSearchResults: TypeaheadDatasetSearchResults) {
        return (
            this.state.searchResults &&
            Object.keys(this.state.searchResults).length > 1 &&
            datasetSearchResults.resultSet.length > 0
        );
    }

    selectInputElement(): HTMLInputElement {
        return document.querySelector(`#${this.options.identifiers.input.idName}`) as HTMLInputElement;
    }

    onInputElementClearButtonClickHandler(_event: Event): void {
        const inputElement = this.selectInputElement();
        inputElement.value = "";

        this.state.query = "";
        this.closeMenu();

        inputElement.focus();
    }

    onInputElementEnterHandler(event: Event): void {
        this.options.onInputElementEnter(event);
        this.closeMenu();
    }

    onInputElementInputHandler(event: Event): void {
        this.state.query = (event.target as HTMLInputElement).value;
        if (this.state.query.length >= this.options.minLength) {
            this.search();
            this.openMenu();
        }
    }

    onMenuItemClickHandler(event: Event): void {
        const selectedItemValue = (event.target as HTMLButtonElement).value;
        const inputElement = this.selectInputElement();

        inputElement.value = selectedItemValue;
        this.closeMenu();
        inputElement.focus();
        inputElement.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter" }));
    }
}
