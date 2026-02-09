// authHelpers.js
export const saveUser = (user) => {
  localStorage.setItem("noki_user", JSON.stringify(user));
  localStorage.setItem("noki_isAuthenticated", "true");
};

export const signOut = () => {
  localStorage.removeItem("noki_isAuthenticated");
  // keep stored user or remove depending on your needs:
  // localStorage.removeItem("noki_user");
};
